from collections import Counter, defaultdict
from db import WEEKDAYS, get_db

PRIORITY_RANK = {'High': 0, 'Medium': 1, 'Low': 2}


def time_to_minutes(t: str) -> int:
    parts = t.split(':')
    return int(parts[0]) * 60 + int(parts[1])


def minutes_to_time(m: int) -> str:
    return f'{m // 60:02d}:{m % 60:02d}'


def slots_overlap(start_a: int, dur_a: int, start_b: int, dur_b: int) -> bool:
    return start_a < start_b + dur_b and start_b < start_a + dur_a


def find_conflicts(conn, user_id: int, weekday: str, start_time: str, duration: int, exclude_id: int | None = None):
    if weekday not in WEEKDAYS:
        return [{'error': 'Scheduling is only allowed Monday through Friday'}]
    start_m = time_to_minutes(start_time)
    rows = conn.execute(
        '''SELECT id, title, start_time, duration FROM schedule_items
           WHERE user_id = ? AND weekday = ? AND status NOT IN ('Skipped', 'Postponed')''',
        (user_id, weekday)
    ).fetchall()
    conflicts = []
    for r in rows:
        if exclude_id and r['id'] == exclude_id:
            continue
        r_start = time_to_minutes(r['start_time'])
        if slots_overlap(start_m, duration, r_start, r['duration']):
            conflicts.append(dict(r))
    return conflicts


def find_next_available_slot(occupied: list[tuple[int, int]], preferred_start: int, duration: int) -> int | None:
    day_start = 6 * 60
    day_end = 22 * 60
    # Try preferred_start first
    if preferred_start >= day_start and preferred_start + duration <= day_end:
        if not any(slots_overlap(preferred_start, duration, s, d) for s, d in occupied):
            return preferred_start
    # Scan in 15-minute increments
    for candidate in range(day_start, day_end - duration + 1, 15):
        if not any(slots_overlap(candidate, duration, s, d) for s, d in occupied):
            return candidate
    return None


def generate_adaptive_schedule(conn, user_id: int):
    # Clear existing non-completed/non-missed auto-generated or pending scheduled items?
    # Keep Completed, Missed, Skipped, Postponed history; regenerate Scheduled items cleanly
    conn.execute(
        "DELETE FROM schedule_items WHERE user_id = ? AND status = 'Scheduled'",
        (user_id,)
    )

    occupied_by_day: dict[str, list[tuple[int, int]]] = {d: [] for d in WEEKDAYS}

    # Account for already completed/locked items
    existing = conn.execute(
        "SELECT weekday, start_time, duration FROM schedule_items WHERE user_id = ? AND status = 'Completed'",
        (user_id,)
    ).fetchall()
    for row in existing:
        if row['weekday'] in occupied_by_day:
            occupied_by_day[row['weekday']].append((time_to_minutes(row['start_time']), row['duration']))

    # 1. Place active routines first, sorted by priority
    routines = conn.execute(
        'SELECT * FROM routines WHERE user_id = ? AND is_active = 1',
        (user_id,)
    ).fetchall()
    routines_sorted = sorted(routines, key=lambda r: PRIORITY_RANK.get(r['priority'], 1))

    created = []
    for r in routines_sorted:
        day = r['preferred_weekday'] if r['preferred_weekday'] in WEEKDAYS else 'Monday'
        pref_m = time_to_minutes(r['start_time'])
        slot = find_next_available_slot(occupied_by_day[day], pref_m, r['duration'])
        if slot is None:
            # Try other weekdays Mon-Fri
            for alt_day in WEEKDAYS:
                slot = find_next_available_slot(occupied_by_day[alt_day], pref_m, r['duration'])
                if slot is not None:
                    day = alt_day
                    break
        if slot is not None:
            occupied_by_day[day].append((slot, r['duration']))
            cur = conn.execute(
                '''INSERT INTO schedule_items
                   (user_id, routine_id, title, category, weekday, start_time, duration, priority, status, is_recurring, notes)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Scheduled', 1, ?)''',
                (user_id, r['id'], r['activity_name'], r['category'], day, minutes_to_time(slot), r['duration'], r['priority'], r['description'])
            )
            created.append(cur.lastrowid)

    # 2. Place pending tasks sorted by priority and deadline
    tasks = conn.execute(
        "SELECT * FROM tasks WHERE user_id = ? AND status = 'Pending'",
        (user_id,)
    ).fetchall()
    tasks_sorted = sorted(tasks, key=lambda t: (PRIORITY_RANK.get(t['priority'], 1), t['deadline'] or '9999-12-31'))

    for t in tasks_sorted:
        pref_m = time_to_minutes(t['preferred_time'] or '09:00')
        placed = False
        for day in WEEKDAYS:
            slot = find_next_available_slot(occupied_by_day[day], pref_m, t['duration'])
            if slot is not None:
                occupied_by_day[day].append((slot, t['duration']))
                cur = conn.execute(
                    '''INSERT INTO schedule_items
                       (user_id, task_id, title, category, weekday, start_time, duration, priority, status, is_recurring, notes)
                       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Scheduled', 0, ?)''',
                    (user_id, t['id'], t['title'], t['category'], day, minutes_to_time(slot), t['duration'], t['priority'], t['description'])
                )
                created.append(cur.lastrowid)
                placed = True
                break
        if not placed:
            continue

    conn.commit()
    return len(created)


def detect_routines_for_user(conn, user_id: int):
    # Rule-based detection: analyze schedule_items & tasks for repeated activity names
    items = conn.execute(
        'SELECT title, category, weekday, start_time, duration FROM schedule_items WHERE user_id = ?',
        (user_id,)
    ).fetchall()
    existing_routines = conn.execute(
        'SELECT LOWER(activity_name) as name FROM routines WHERE user_id = ?',
        (user_id,)
    ).fetchall()
    existing_names = {r['name'] for r in existing_routines}

    grouped = defaultdict(list)
    for item in items:
        key = item['title'].strip().lower()
        grouped[key].append(item)

    # Clear old pending suggestions and recompute deterministically
    conn.execute("DELETE FROM routine_suggestions WHERE user_id = ? AND status = 'Pending'", (user_id,))

    suggestions = []
    for key, group in grouped.items():
        if len(group) < 2 or key in existing_names:
            continue
        weekdays = Counter(g['weekday'] for g in group if g['weekday'] in WEEKDAYS)
        times = Counter(g['start_time'] for g in group)
        top_day, day_count = weekdays.most_common(1)[0] if weekdays else ('Monday', 1)
        top_time, time_count = times.most_common(1)[0]
        avg_duration = round(sum(g['duration'] for g in group) / len(group))
        # Confidence based on occurrences, weekday consistency, and time consistency
        occ_score = min(len(group) * 15, 45)
        day_score = round((day_count / len(group)) * 30)
        time_score = round((time_count / len(group)) * 25)
        confidence = min(98, occ_score + day_score + time_score)

        reason = (
            f"Detected {len(group)} occurrences of '{group[0]['title']}', "
            f"most frequently on {top_day} around {top_time}."
        )
        cur = conn.execute(
            '''INSERT INTO routine_suggestions
               (user_id, activity_name, category, suggested_weekday, suggested_time, duration, confidence, occurrences, reason, status)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending')''',
            (user_id, group[0]['title'], group[0]['category'], top_day, top_time, avg_duration, confidence, len(group), reason)
        )
        suggestions.append(cur.lastrowid)

    conn.commit()
    return len(suggestions)


def seed_demo_data(conn, user_id: int):
    # Default settings
    conn.execute(
        'INSERT OR IGNORE INTO user_settings (user_id) VALUES (?)',
        (user_id,)
    )
    # Seed 4 initial routines (Mon-Fri only)
    routines = [
        (user_id, 'Morning Deep Work', 'Work', 'Monday', '09:00', 90, 'High', 'Focused coding and architecture block'),
        (user_id, 'Team Standup', 'Work', 'Tuesday', '10:00', 30, 'Medium', 'Daily sync with engineering team'),
        (user_id, 'Mindful Walk', 'Health', 'Wednesday', '12:30', 30, 'Medium', 'Midday outdoor walk to reset'),
        (user_id, 'Weekly Review', 'Planning', 'Friday', '15:00', 45, 'High', 'Review completed tasks and plan next week'),
    ]
    conn.executemany(
        '''INSERT INTO routines
           (user_id, activity_name, category, preferred_weekday, start_time, duration, priority, description)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)''',
        routines
    )

    # Seed tasks
    tasks = [
        (user_id, 'Prepare Sprint Slides', 'Work', 45, 'High', '2026-12-04', '11:00', 'Pending', 'Draft slides for Friday demo'),
        (user_id, 'Read Research Paper', 'Learning', 30, 'Low', '2026-12-03', '16:00', 'Pending', 'Notes on adaptive scheduling'),
    ]
    conn.executemany(
        '''INSERT INTO tasks
           (user_id, title, category, duration, priority, deadline, preferred_time, status, description)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)''',
        tasks
    )

    # Seed some historical/repeated schedule items for routine detection + analytics
    history_items = [
        (user_id, None, None, 'Morning Deep Work', 'Work', 'Monday', '09:00', 90, 'High', 'Completed', 1, 'Completed session'),
        (user_id, None, None, 'Inbox Zero', 'Planning', 'Tuesday', '08:30', 20, 'Low', 'Completed', 0, 'Cleared emails'),
        (user_id, None, None, 'Inbox Zero', 'Planning', 'Thursday', '08:30', 20, 'Low', 'Completed', 0, 'Cleared emails'),
        (user_id, None, None, 'Inbox Zero', 'Planning', 'Friday', '08:30', 20, 'Low', 'Completed', 0, 'Cleared emails'),
        (user_id, None, None, 'Client Follow-up', 'Work', 'Friday', '16:00', 30, 'Medium', 'Missed', 0, 'Missed on Friday'),
    ]
    conn.executemany(
        '''INSERT INTO schedule_items
           (user_id, routine_id, task_id, title, category, weekday, start_time, duration, priority, status, is_recurring, notes)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)''',
        history_items
    )

    # Seed notifications
    notifs = [
        (user_id, 'Upcoming Routine', 'Morning Deep Work starts in 15 minutes (09:00).', 'Reminder', 'Browser'),
        (user_id, 'Friday Activity Missed', 'Client Follow-up on Friday was missed. Approve moving it to Monday.', 'Reschedule', 'Email'),
    ]
    conn.executemany(
        'INSERT INTO notifications (user_id, title, message, notif_type, channel) VALUES (?, ?, ?, ?, ?)',
        notifs
    )

    conn.commit()
    generate_adaptive_schedule(conn, user_id)
    detect_routines_for_user(conn, user_id)
