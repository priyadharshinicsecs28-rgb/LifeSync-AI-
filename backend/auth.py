import os
import datetime
from functools import wraps
import jwt
from flask import request, jsonify, g
from werkzeug.security import generate_password_hash, check_password_hash
from db import get_db

SECRET_KEY = os.environ.get('LIFESYNC_SECRET', 'lifesync-dev-secret-key-change-in-prod')


def hash_password(password: str) -> str:
    return generate_password_hash(password)


def verify_password(password: str, password_hash: str) -> bool:
    return check_password_hash(password_hash, password)


def create_token(user_id: int, email: str) -> str:
    payload = {
        'user_id': user_id,
        'email': email,
        'exp': datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(days=7),
    }
    return jwt.encode(payload, SECRET_KEY, algorithm='HS256')


def token_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        auth_header = request.headers.get('Authorization', '')
        if not auth_header.startswith('Bearer '):
            return jsonify({'error': 'Authentication token is missing'}), 401
        token = auth_header.split(' ', 1)[1].strip()
        try:
            data = jwt.decode(token, SECRET_KEY, algorithms=['HS256'])
            conn = get_db()
            user = conn.execute(
                'SELECT id, name, email, created_at FROM users WHERE id = ?',
                (data['user_id'],)
            ).fetchone()
            conn.close()
            if not user:
                return jsonify({'error': 'User not found'}), 401
            g.current_user = dict(user)
        except jwt.ExpiredSignatureError:
            return jsonify({'error': 'Token has expired'}), 401
        except jwt.InvalidTokenError:
            return jsonify({'error': 'Invalid token'}), 401
        return f(*args, **kwargs)
    return decorated
