import os
from flask import Flask, request, jsonify, g
from flask_cors import CORS
from db import init_db, get_db, WEEKDAYS
from auth import hash_password, verify_password, create_token, token_required
from services import (
    find_conflicts,
    generate_adaptive_schedule,
    detect_routines_for_user,
    seed_demo_data,
)

app = Flask(__name__)
CORS(
    app,
    resources={
        r"/api/*": {
            "origins": [
                "https://life-sync-ai-zootopia1.vercel.app",
                "https://life-sync-ai-ten.vercel.app",
                "http://localhost:5173",
                "http://127.0.0.1:5173",
            ]
        }
    },
    supports_credentials=True,
)

init_db()


@app.route('/api/health', methods=['GET'])
def health():
    return jsonify({'status': 'success', 'message': 'LifeSync AI backend is running'})


# ---------------- AUTH ----------------
@app.route('/api/auth/register', methods=['POST'])
def register():
    data = request.get_json() or {}
    name = (data.get('name') or '').strip()
    email = (data.get('email') or '').strip().lower()
    password = data.get('password') or ''

    if not name or not email or len(password) < 6:
        return jsonify({'error': 'Name, valid email, and password (min 6 chars) are required'}), 400

    conn = get_db()
    existing = conn.execute('SELECT id FROM users WHERE email = ?', (email,)).fetchone()
    if existing:
        conn.close()
        return jsonify({'error': 'Email is already registered'}), 409

    cur = conn.execute(
        'INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)',
        (name, email, hash_password(password))
    )
    user_id = cur.lastrowid
    conn.commit()

    if data.get('seed_demo', True):
        seed_demo_data(conn, user_id)
    else:
        conn.execute('INSERT OR IGNORE INTO user_settings (user_id) VALUES (?)', (user_id,))
        conn.commit()

    user = dict(conn.execute('SELECT id, name, email, created_at FROM users WHERE id = ?', (user_id,)).fetchone())
    conn.close()
    token = create_token(user_id, email)
    return jsonify({'token': token, 'user': user}), 201


@app.route('/api/auth/login', methods=['POST'])
def login():
    data = request.get_json() or {}
    email = (data.get('email') or '').strip().lower()
    password = data.get('password') or ''

    conn = get_db()
    user = conn.execute('SELECT * FROM users WHERE email = ?', (email,)).fetchone()
    conn.close()
    if not user or not verify_password(password, user['password_hash']):
        return jsonify({'error': 'Invalid email or password'}), 401

    token = create_token(user['id'], user['email'])
    return jsonify({
        'token': token,
        'user': {
            'id': user['id'],
            'name': user['name'],
            'email': user['email'],
            'created_at': user['created_at'],
        }
    })


@app.route('/api/auth/me', methods=['GET'])
@token_required
def me():
    return jsonify({'user': g.current_user})


# ---------------- ROUTINES ----------------
@app.route('/api/routines', methods=['GET'])
@token_required
def list_routines():
    conn = get_db()
    rows = conn.execute(
        'SELECT * FROM routines WHERE user_id = ? ORDER BY id DESC',
        (g.current_user['id'],)
    ).fetchall()
    conn.close()
    return jsonify([dict(r) for r in rows])


@app.route('/api/routines', methods=['POST'])
@token_required
def create_routine():
    data = request.get_json() or {}
    weekday = data.get('preferred_weekday', 'Monday')
    if weekday not in WEEKDAYS:
        return jsonify({'error': 'Preferred weekday must be Monday through Friday'}), 400

    conn = get_db()
    cur = conn.execute(
        '''INSERT INTO routines
           (user_id, activity_name, category, preferred_weekday, start_time, duration, priority, description)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)''',
        (
            g.current_user['id'],
            data.get('activity_name', '').strip(),
            data.get('category', 'Work'),
            weekday,
            data.get('start_time', '09:00'),
            int(data.get('duration', 30)),
            data.get('priority', 'Medium'),
            data.get('description', ''),
        )
    )
    conn.commit()
    row = dict(conn.execute('SELECT * FROM routines WHERE id = ?', (cur.lastrowid,)).fetchone())
    conn.close()
    return jsonify(row), 201


@app.route('/api/routines/bulk', methods=['POST'])
@token_required
def bulk_create_routines():
    items = (request.get_json() or {}).get('routines', [])
    conn = get_db()
    created = []
    for item in items:
        weekday = item.get('preferred_weekday', 'Monday')
        if weekday not in WEEKDAYS:
            continue
        cur = conn.execute(
            '''INSERT INTO routines
               (user_id, activity_name, category, preferred_weekday, start_time, duration, priority, description)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?)''',
            (
                g.current_user['id'],
                item.get('activity_name', '').strip(),
                item.get('category', 'Work'),
                weekday,
                item.get('start_time', '09:00'),
                int(item.get('duration', 30)),
                item.get('priority', 'Medium'),
                item.get('description', ''),
            )
        )
        created.append(cur.lastrowid)
    conn.commit()
    generate_adaptive_schedule(conn, g.current_user['id'])
    conn.close()
    return jsonify({'created_ids': created}), 201


@app.route('/api/routines/<int:routine_id>', methods=['PUT'])
@token_required
def update_routine(routine_id):
    data = request.get_json() or {}
    weekday = data.get('preferred_weekday', 'Monday')
    if weekday not in WEEKDAYS:
        return jsonify({'error': 'Preferred weekday must be Monday through Friday'}), 400

    conn = get_db()
    conn.execute(
        '''UPDATE routines
           SET activity_name = ?, category = ?, preferred_weekday = ?, start_time = ?,
               duration = ?, priority = ?, description = ?, is_active = ?
           WHERE id = ? AND user_id = ?''',
        (
            data.get('activity_name'),
            data.get('category'),
            weekday,
            data.get('start_time'),
            int(data.get('duration', 30)),
            data.get('priority', 'Medium'),
            data.get('description', ''),
            int(data.get('is_active', 1)),
            routine_id,
            g.current_user['id'],
        )
    )
    conn.commit()
    row = conn.execute('SELECT * FROM routines WHERE id = ? AND user_id = ?', (routine_id, g.current_user['id'])).fetchone()
    conn.close()
    if not row:
        return jsonify({'error': 'Routine not found'}), 404
    return jsonify(dict(row))


@app.route('/api/routines/<int:routine_id>', methods=['DELETE'])
@token_required
def delete_routine(routine_id):
    conn = get_db()
    conn.execute('DELETE FROM routines WHERE id = ? AND user_id = ?', (routine_id, g.current_user['id']))
    conn.commit()
    conn.close()
    return jsonify({'deleted': True})


# ---------------- TASKS ----------------
@app.route('/api/tasks', methods=['GET'])
@token_required
def list_tasks():
    conn = get_db()
    rows = conn.execute('SELECT * FROM tasks WHERE user_id = ? ORDER BY id DESC', (g.current_user['id'],)).fetchall()
    conn.close()
    return jsonify([dict(r) for r in rows])


@app.route('/api/tasks', methods=['POST'])
@token_required
def create_task():
    data = request.get_json() or {}
    conn = get_db()
    cur = conn.execute(
        '''INSERT INTO tasks (user_id, title, category, duration, priority, deadline, preferred_time, status, description)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)''',
        (
            g.current_user['id'],
            data.get('title', '').strip(),
            data.get('category', 'Work'),
            int(data.get('duration', 30)),
            data.get('priority', 'Medium'),
            data.get('deadline', ''),
            data.get('preferred_time', '09:00'),
            data.get('status', 'Pending'),
            data.get('description', ''),
        )
    )
    conn.commit()
    row = dict(conn.execute('SELECT * FROM tasks WHERE id = ?', (cur.lastrowid,)).fetchone())
    conn.close()
    return jsonify(row), 201


@app.route('/api/tasks/<int:task_id>', methods=['PUT'])
@token_required
def update_task(task_id):
    data = request.get_json() or {}
    conn = get_db()
    conn.execute(
        '''UPDATE tasks SET title = ?, category = ?, duration = ?, priority = ?, deadline = ?,
           preferred_time = ?, status = ?, description = ?
           WHERE id = ? AND user_id = ?''',
        (
            data.get('title'),
            data.get('category'),
            int(data.get('duration', 30)),
            data.get('priority', 'Medium'),
            data.get('deadline', ''),
            data.get('preferred_time', '09:00'),
            data.get('status', 'Pending'),
            data.get('description', ''),
            task_id,
            g.current_user['id'],
        )
    )
    conn.commit()
    row = conn.execute('SELECT * FROM tasks WHERE id = ? AND user_id = ?', (task_id, g.current_user['id'])).fetchone()
    conn.close()
    if not row:
        return jsonify({'error': 'Task not found'}), 404
    return jsonify(dict(row))


@app.route('/api/tasks/<int:task_id>', methods=['DELETE'])
@token_required
def delete_task(task_id):
    conn = get_db()
    conn.execute('DELETE FROM tasks WHERE id = ? AND user_id = ?', (task_id, g.current_user['id']))
    conn.commit()
    conn.close()
    return jsonify({'deleted': True})


# ---------------- SCHEDULE & RESCHEDULING ----------------
@app.route('/api/schedule', methods=['GET'])
@token_required
def get_schedule():
    conn = get_db()
    rows = conn.execute(
        'SELECT * FROM schedule_items WHERE user_id = ? ORDER BY start_time ASC',
        (g.current_user['id'],)
    ).fetchall()
    conn.close()
    return jsonify([dict(r) for r in rows])


@app.route('/api/schedule/generate', methods=['POST'])
@token_required
def run_schedule_generation():
    conn = get_db()
    count = generate_adaptive_schedule(conn, g.current_user['id'])
    conn.execute(
        'INSERT INTO notifications (user_id, title, message, notif_type, channel) VALUES (?, ?, ?, ?, ?)',
        (g.current_user['id'], 'Schedule Updated', f'Adaptive scheduler placed {count} Monday–Friday items.', 'Schedule', 'Browser')
    )
    conn.commit()
    conn.close()
    return jsonify({'scheduled_count': count})


@app.route('/api/schedule/<int:item_id>', methods=['PUT'])
@token_required
def update_schedule_item(item_id):
    data = request.get_json() or {}
    conn = get_db()
    existing = conn.execute(
        'SELECT * FROM schedule_items WHERE id = ? AND user_id = ?',
        (item_id, g.current_user['id'])
    ).fetchone()
    if not existing:
        conn.close()
        return jsonify({'error': 'Schedule item not found'}), 404

    weekday = data.get('weekday', existing['weekday'])
    start_time = data.get('start_time', existing['start_time'])
    duration = int(data.get('duration', existing['duration']))
    status = data.get('status', existing['status'])
    apply_future = bool(data.get('apply_to_future', False))

    if weekday not in WEEKDAYS:
        conn.close()
        return jsonify({'error': 'Activities can only be scheduled Monday through Friday'}), 400

    if status not in ('Skipped', 'Postponed'):
        conflicts = find_conflicts(conn, g.current_user['id'], weekday, start_time, duration, exclude_id=item_id)
        if conflicts:
            conn.close()
            return jsonify({'error': 'Time slot conflict detected', 'conflicts': conflicts}), 409

    conn.execute(
        '''UPDATE schedule_items
           SET weekday = ?, start_time = ?, duration = ?, status = ?, notes = ?
           WHERE id = ? AND user_id = ?''',
        (weekday, start_time, duration, status, data.get('notes', existing['notes']), item_id, g.current_user['id'])
    )

    if apply_future and existing['routine_id']:
        conn.execute(
            'UPDATE routines SET preferred_weekday = ?, start_time = ?, duration = ? WHERE id = ? AND user_id = ?',
            (weekday, start_time, duration, existing['routine_id'], g.current_user['id'])
        )

    conn.execute(
        'INSERT INTO notifications (user_id, title, message, notif_type, channel) VALUES (?, ?, ?, ?, ?)',
        (g.current_user['id'], 'Activity Rescheduled', f"'{existing['title']}' updated to {weekday} at {start_time} ({status}).", 'Reschedule', 'Browser')
    )
    conn.commit()
    updated = dict(conn.execute('SELECT * FROM schedule_items WHERE id = ?', (item_id,)).fetchone())
    conn.close()
    return jsonify(updated)


@app.route('/api/schedule/<int:item_id>/approve-friday-move', methods=['POST'])
@token_required
def approve_friday_move(item_id):
    data = request.get_json() or {}
    target_day = data.get('target_weekday', 'Monday')
    if target_day not in WEEKDAYS:
        return jsonify({'error': 'Target weekday must be Monday through Friday'}), 400

    conn = get_db()
    existing = conn.execute(
        'SELECT * FROM schedule_items WHERE id = ? AND user_id = ?',
        (item_id, g.current_user['id'])
    ).fetchone()
    if not existing:
        conn.close()
        return jsonify({'error': 'Schedule item not found'}), 404

    conflicts = find_conflicts(conn, g.current_user['id'], target_day, existing['start_time'], existing['duration'], exclude_id=item_id)
    if conflicts:
        conn.close()
        return jsonify({'error': f'Conflict on {target_day} at {existing["start_time"]}', 'conflicts': conflicts}), 409

    conn.execute(
        "UPDATE schedule_items SET weekday = ?, status = 'Scheduled' WHERE id = ? AND user_id = ?",
        (target_day, item_id, g.current_user['id'])
    )
    conn.execute(
        'INSERT INTO notifications (user_id, title, message, notif_type, channel) VALUES (?, ?, ?, ?, ?)',
        (g.current_user['id'], 'Friday Activity Moved', f"Approved moving '{existing['title']}' to {target_day}.", 'Reschedule', 'Browser')
    )
    conn.commit()
    updated = dict(conn.execute('SELECT * FROM schedule_items WHERE id = ?', (item_id,)).fetchone())
    conn.close()
    return jsonify(updated)


# ---------------- ROUTINE DETECTION ----------------
@app.route('/api/detection', methods=['GET'])
@token_required
def list_suggestions():
    conn = get_db()
    rows = conn.execute(
        'SELECT * FROM routine_suggestions WHERE user_id = ? ORDER BY confidence DESC',
        (g.current_user['id'],)
    ).fetchall()
    conn.close()
    return jsonify([dict(r) for r in rows])


@app.route('/api/detection/run', methods=['POST'])
@token_required
def run_detection():
    conn = get_db()
    count = detect_routines_for_user(conn, g.current_user['id'])
    rows = conn.execute(
        'SELECT * FROM routine_suggestions WHERE user_id = ? ORDER BY confidence DESC',
        (g.current_user['id'],)
    ).fetchall()
    conn.close()
    return jsonify({'detected_count': count, 'suggestions': [dict(r) for r in rows]})


@app.route('/api/detection/<int:sug_id>/respond', methods=['POST'])
@token_required
def respond_suggestion(sug_id):
    data = request.get_json() or {}
    action = data.get('action')  # 'accept' | 'reject'
    conn = get_db()
    sug = conn.execute(
        'SELECT * FROM routine_suggestions WHERE id = ? AND user_id = ?',
        (sug_id, g.current_user['id'])
    ).fetchone()
    if not sug:
        conn.close()
        return jsonify({'error': 'Suggestion not found'}), 404

    if action == 'accept':
        weekday = data.get('suggested_weekday', sug['suggested_weekday'])
        if weekday not in WEEKDAYS:
            weekday = 'Monday'
        conn.execute(
            '''INSERT INTO routines
               (user_id, activity_name, category, preferred_weekday, start_time, duration, priority, description)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?)''',
            (
                g.current_user['id'],
                data.get('activity_name', sug['activity_name']),
                data.get('category', sug['category']),
                weekday,
                data.get('suggested_time', sug['suggested_time']),
                int(data.get('duration', sug['duration'])),
                data.get('priority', 'Medium'),
                sug['reason'],
            )
        )
        conn.execute("UPDATE routine_suggestions SET status = 'Accepted' WHERE id = ?", (sug_id,))
        generate_adaptive_schedule(conn, g.current_user['id'])
    elif action == 'reject':
        conn.execute("UPDATE routine_suggestions SET status = 'Rejected' WHERE id = ?", (sug_id,))
    else:
        conn.close()
        return jsonify({'error': 'Invalid action'}), 400

    conn.commit()
    conn.close()
    return jsonify({'status': 'ok', 'action': action})


# ---------------- NOTIFICATIONS ----------------
@app.route('/api/notifications', methods=['GET'])
@token_required
def list_notifications():
    conn = get_db()
    rows = conn.execute(
        'SELECT * FROM notifications WHERE user_id = ? ORDER BY id DESC',
        (g.current_user['id'],)
    ).fetchall()
    conn.close()
    return jsonify([dict(r) for r in rows])


@app.route('/api/notifications/<int:notif_id>/read', methods=['POST'])
@token_required
def mark_notification_read(notif_id):
    conn = get_db()
    conn.execute('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?', (notif_id, g.current_user['id']))
    conn.commit()
    conn.close()
    return jsonify({'read': True})


# ---------------- ANALYTICS ----------------
@app.route('/api/analytics', methods=['GET'])
@token_required
def get_analytics():
    conn = get_db()
    items = conn.execute(
        'SELECT * FROM schedule_items WHERE user_id = ?',
        (g.current_user['id'],)
    ).fetchall()
    conn.close()

    weekday_stats = {d: {'day': d[:3], 'planned': 0, 'completed': 0, 'missed': 0} for d in WEEKDAYS}
    completed = 0
    missed = 0
    total = 0

    for item in items:
        day = item['weekday']
        if day not in weekday_stats:
            continue
        total += 1
        weekday_stats[day]['planned'] += 1
        if item['status'] == 'Completed':
            completed += 1
            weekday_stats[day]['completed'] += 1
        elif item['status'] == 'Missed':
            missed += 1
            weekday_stats[day]['missed'] += 1

    completion_pct = round((completed / total) * 100) if total > 0 else 0
    consistency = round(((total - missed) / total) * 100) if total > 0 else 100

    return jsonify({
        'completed_count': completed,
        'missed_count': missed,
        'total_planned': total,
        'weekly_completion_pct': completion_pct,
        'routine_consistency_pct': consistency,
        'by_weekday': [weekday_stats[d] for d in WEEKDAYS],
    })


# ---------------- SETTINGS ----------------
@app.route('/api/settings', methods=['GET'])
@token_required
def get_settings():
    conn = get_db()
    conn.execute('INSERT OR IGNORE INTO user_settings (user_id) VALUES (?)', (g.current_user['id'],))
    conn.commit()
    row = dict(conn.execute('SELECT * FROM user_settings WHERE user_id = ?', (g.current_user['id'],)).fetchone())
    conn.close()
    return jsonify(row)


@app.route('/api/settings', methods=['PUT'])
@token_required
def update_settings():
    data = request.get_json() or {}
    conn = get_db()
    conn.execute(
        '''UPDATE user_settings
           SET browser_notifications = ?, email_reminders = ?, advance_minutes = ?,
               quiet_start = ?, quiet_end = ?, weekend_pause = ?
           WHERE user_id = ?''',
        (
            int(bool(data.get('browser_notifications', True))),
            int(bool(data.get('email_reminders', True))),
            int(data.get('advance_minutes', 15)),
            data.get('quiet_start', '22:00'),
            data.get('quiet_end', '07:00'),
            int(bool(data.get('weekend_pause', True))),
            g.current_user['id'],
        )
    )
    conn.commit()
    row = dict(conn.execute('SELECT * FROM user_settings WHERE user_id = ?', (g.current_user['id'],)).fetchone())
    conn.close()
    return jsonify(row)


if __name__ == '__main__':
    app.run(host='0.0.0.0', port=int(os.environ.get('PORT', 5000)), debug=False)
