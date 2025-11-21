from flask import Flask, render_template, request, jsonify
import json
import os
from datetime import datetime
from pathlib import Path

app = Flask(__name__)
app.config['SECRET_KEY'] = 'kolo-fortuny-secret-key'

# Ścieżki do katalogów z danymi
DATA_DIR = Path('Data')
PUZZLES_DIR = DATA_DIR / 'puzzles'
GAME_STATE_FILE = DATA_DIR / 'current_game.json'

# Utworzenie katalogów jeśli nie istnieją
DATA_DIR.mkdir(exist_ok=True)
PUZZLES_DIR.mkdir(exist_ok=True)


class GameState:
    def __init__(self):
        self.players = []
        self.current_player_index = 0
        self.current_puzzle_index = 0
        self.puzzle_set_name = None
        self.puzzles = []
        self.revealed_letters = set()
        self.guessed_letters = []
        self.skipped_players = set()
        self.game_started = False

    def to_dict(self):
        return {
            'players': self.players,
            'current_player_index': self.current_player_index,
            'current_puzzle_index': self.current_puzzle_index,
            'puzzle_set_name': self.puzzle_set_name,
            'puzzles': self.puzzles,
            'revealed_letters': list(self.revealed_letters),
            'guessed_letters': self.guessed_letters,
            'skipped_players': list(self.skipped_players),
            'game_started': self.game_started,
            'last_saved': datetime.now().isoformat()
        }

    @classmethod
    def from_dict(cls, data):
        state = cls()
        state.players = data.get('players', [])
        state.current_player_index = data.get('current_player_index', 0)
        state.current_puzzle_index = data.get('current_puzzle_index', 0)
        state.puzzle_set_name = data.get('puzzle_set_name')
        state.puzzles = data.get('puzzles', [])
        state.revealed_letters = set(data.get('revealed_letters', []))
        state.guessed_letters = data.get('guessed_letters', [])
        state.skipped_players = set(data.get('skipped_players', []))
        state.game_started = data.get('game_started', False)
        return state

    def save(self):
        with open(GAME_STATE_FILE, 'w', encoding='utf-8') as f:
            json.dump(self.to_dict(), f, ensure_ascii=False, indent=2)

    @classmethod
    def load(cls):
        if GAME_STATE_FILE.exists():
            try:
                with open(GAME_STATE_FILE, 'r', encoding='utf-8') as f:
                    data = json.load(f)
                return cls.from_dict(data)
            except Exception as e:
                print(f"Błąd wczytywania stanu gry: {e}")
        return cls()


# Globalny stan gry
game_state = GameState.load()


@app.route('/')
def index():
    return render_template('index.html')


@app.route('/api/players', methods=['POST'])
def add_players():
    data = request.json
    players_input = data.get('players', [])

    game_state.players = [{'name': name, 'points': 0} for name in players_input]
    game_state.current_player_index = 0
    game_state.save()

    return jsonify({'success': True, 'players': game_state.players})


@app.route('/api/puzzle-sets', methods=['GET'])
def get_puzzle_sets():
    puzzle_files = list(PUZZLES_DIR.glob('*.json'))
    sets = []
    for file in puzzle_files:
        try:
            with open(file, 'r', encoding='utf-8') as f:
                data = json.load(f)
                sets.append({
                    'filename': file.stem,
                    'name': data.get('name', file.stem),
                    'description': data.get('description', ''),
                    'puzzle_count': len(data.get('puzzles', []))
                })
        except Exception as e:
            print(f"Błąd wczytywania {file}: {e}")

    return jsonify({'sets': sets})


@app.route('/api/puzzle-sets', methods=['POST'])
def create_puzzle_set():
    data = request.json
    filename = data.get('filename')

    if not filename:
        return jsonify({'error': 'Brak nazwy pliku'}), 400

    filepath = PUZZLES_DIR / f"{filename}.json"

    puzzle_data = {
        'name': data.get('name', filename),
        'description': data.get('description', ''),
        'puzzles': data.get('puzzles', [])
    }

    with open(filepath, 'w', encoding='utf-8') as f:
        json.dump(puzzle_data, f, ensure_ascii=False, indent=2)

    return jsonify({'success': True, 'message': 'Zestaw utworzony'})


@app.route('/api/puzzle-sets/<filename>', methods=['GET'])
def get_puzzle_set(filename):
    filepath = PUZZLES_DIR / f"{filename}.json"

    if not filepath.exists():
        return jsonify({'error': 'Zestaw nie istnieje'}), 404

    with open(filepath, 'r', encoding='utf-8') as f:
        data = json.load(f)

    return jsonify(data)


@app.route('/api/game/start', methods=['POST'])
def start_game():
    data = request.json
    puzzle_set_name = data.get('puzzle_set')

    filepath = PUZZLES_DIR / f"{puzzle_set_name}.json"

    if not filepath.exists():
        return jsonify({'error': 'Zestaw nie istnieje'}), 404

    with open(filepath, 'r', encoding='utf-8') as f:
        puzzle_data = json.load(f)

    game_state.puzzle_set_name = puzzle_set_name
    game_state.puzzles = puzzle_data.get('puzzles', [])
    game_state.current_puzzle_index = 0
    game_state.revealed_letters = set()
    game_state.guessed_letters = []
    game_state.skipped_players = set()
    game_state.game_started = True
    game_state.save()

    return jsonify({
        'success': True,
        'game_started': True,
        'players': game_state.players,
        'current_player_index': game_state.current_player_index,
        'current_puzzle': get_current_puzzle_data(),
        'guessed_letters': game_state.guessed_letters
    })


@app.route('/api/game/state', methods=['GET'])
def get_game_state():
    if not game_state.game_started:
        return jsonify({'game_started': False})

    return jsonify({
        'game_started': True,
        'players': game_state.players,
        'current_player_index': game_state.current_player_index,
        'current_puzzle': get_current_puzzle_data(),
        'guessed_letters': game_state.guessed_letters
    })


@app.route('/api/game/guess-letter', methods=['POST'])
def guess_letter():
    data = request.json
    letter = data.get('letter', '').upper()

    if not letter or letter in game_state.guessed_letters:
        return jsonify({'error': 'Nieprawidłowa litera'}), 400

    game_state.guessed_letters.append(letter)

    current_puzzle = game_state.puzzles[game_state.current_puzzle_index]
    phrase = current_puzzle['phrase'].upper()

    letter_found = letter in phrase
    letter_count = 0

    if letter_found:
        game_state.revealed_letters.add(letter)
        # Policz ile razy litera występuje w haśle i dodaj tyle punktów
        letter_count = phrase.count(letter)
        game_state.players[game_state.current_player_index]['points'] += letter_count
    else:
        # Następny gracz
        move_to_next_player()

    game_state.save()

    return jsonify({
        'success': True,
        'letter_found': letter_found,
        'letter_count': letter_count,
        'current_player_index': game_state.current_player_index,
        'current_puzzle': get_current_puzzle_data(),
        'players': game_state.players
    })


@app.route('/api/game/guess-phrase', methods=['POST'])
def guess_phrase():
    data = request.json
    guessed_phrase = data.get('phrase', '').strip()

    current_puzzle = game_state.puzzles[game_state.current_puzzle_index]
    correct_phrase = current_puzzle['phrase']

    is_correct = guessed_phrase.upper() == correct_phrase.upper()

    if is_correct:
        # Dodaj 10 punktów za odgadnięcie całego hasła
        game_state.players[game_state.current_player_index]['points'] += 10

        # Przejdź do następnego hasła
        game_state.current_puzzle_index += 1
        game_state.revealed_letters = set()
        game_state.guessed_letters = []
        game_state.skipped_players = set()

        game_finished = game_state.current_puzzle_index >= len(game_state.puzzles)

        game_state.save()

        return jsonify({
            'success': True,
            'correct': True,
            'game_finished': game_finished,
            'players': game_state.players,
            'current_puzzle': get_current_puzzle_data() if not game_finished else None
        })
    else:
        # Gracz traci kolejkę
        player_index = game_state.current_player_index
        game_state.skipped_players.add(player_index)
        move_to_next_player()
        game_state.save()

        return jsonify({
            'success': True,
            'correct': False,
            'current_player_index': game_state.current_player_index
        })


@app.route('/api/game/adjust-points', methods=['POST'])
def adjust_points():
    data = request.json
    player_index = data.get('player_index')
    points_change = data.get('points_change', 0)

    if player_index is None or player_index >= len(game_state.players):
        return jsonify({'error': 'Nieprawidłowy gracz'}), 400

    game_state.players[player_index]['points'] += points_change
    game_state.save()

    return jsonify({
        'success': True,
        'players': game_state.players
    })


@app.route('/api/game/next-player', methods=['POST'])
def next_player():
    move_to_next_player()
    game_state.save()

    return jsonify({
        'success': True,
        'current_player_index': game_state.current_player_index
    })


@app.route('/api/game/solve-puzzle', methods=['POST'])
def solve_puzzle():
    """Endpoint do rozwiązania hasła przez odkrycie wszystkich liter"""
    # Dodaj 10 punktów za rozwiązanie hasła
    game_state.players[game_state.current_player_index]['points'] += 10

    # Przejdź do następnego hasła
    game_state.current_puzzle_index += 1
    game_state.revealed_letters = set()
    game_state.guessed_letters = []
    game_state.skipped_players = set()

    game_finished = game_state.current_puzzle_index >= len(game_state.puzzles)

    game_state.save()

    return jsonify({
        'success': True,
        'game_finished': game_finished,
        'players': game_state.players,
        'current_puzzle': get_current_puzzle_data() if not game_finished else None
    })


@app.route('/api/game/reset', methods=['POST'])
def reset_game():
    global game_state
    game_state = GameState()
    game_state.save()

    return jsonify({'success': True})


def move_to_next_player():
    """Przesuwa do następnego gracza, pomijając tych którzy stracili kolejkę"""
    attempts = 0
    while attempts < len(game_state.players):
        game_state.current_player_index = (game_state.current_player_index + 1) % len(game_state.players)

        if game_state.current_player_index not in game_state.skipped_players:
            break

        attempts += 1

    # Wyczyść pominięcia po pełnej rotacji
    if attempts == len(game_state.players):
        game_state.skipped_players.clear()


def get_current_puzzle_data():
    """Zwraca dane o aktualnym haśle"""
    if game_state.current_puzzle_index >= len(game_state.puzzles):
        return None

    puzzle = game_state.puzzles[game_state.current_puzzle_index]
    phrase = puzzle['phrase'].upper()

    # Przygotuj litery do wyświetlenia
    display_chars = []
    for char in phrase:
        if char.isalpha():
            if char in game_state.revealed_letters:
                display_chars.append({'char': char, 'revealed': True})
            else:
                display_chars.append({'char': char, 'revealed': False})
        else:
            # Spacje i znaki specjalne zawsze widoczne
            display_chars.append({'char': char, 'revealed': True})

    return {
        'category': puzzle['category'],
        'display_chars': display_chars,
        'puzzle_number': game_state.current_puzzle_index + 1,
        'total_puzzles': len(game_state.puzzles)
    }


if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)
