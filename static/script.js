// Globalne zmienne stanu
let players = [];
let currentGameState = null;
const POLISH_ALPHABET = 'AĄBCĆDEĘFGHIJKLŁMNŃOÓPQRSŚTUVWXYZŹŻ'.split('');

// Inicjalizacja
document.addEventListener('DOMContentLoaded', () => {
    checkForSavedGame();
    loadPuzzleSets();
});

// === SETUP GRACZY ===
function addPlayer() {
    const input = document.getElementById('playerNameInput');
    const name = input.value.trim();

    if (name) {
        players.push(name);
        updatePlayersList();
        input.value = '';
        input.focus();

        document.getElementById('confirmPlayersBtn').disabled = players.length === 0;
    }
}

function removePlayer(index) {
    players.splice(index, 1);
    updatePlayersList();
    document.getElementById('confirmPlayersBtn').disabled = players.length === 0;
}

function updatePlayersList() {
    const list = document.getElementById('playersList');
    list.innerHTML = '';

    players.forEach((player, index) => {
        const li = document.createElement('li');
        li.innerHTML = `
            <span>${player}</span>
            <button onclick="removePlayer(${index})">Usuń</button>
        `;
        list.appendChild(li);
    });
}

async function confirmPlayers() {
    if (players.length === 0) return;

    const response = await fetch('/api/players', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ players })
    });

    if (response.ok) {
        document.getElementById('puzzleSetBox').style.display = 'block';
        document.getElementById('confirmPlayersBtn').disabled = true;
        await loadPuzzleSets();
    } else {
        console.error('Błąd podczas dodawania graczy');
    }
}

// === ZARZĄDZANIE ZESTAWAMI HASEŁ ===
async function loadPuzzleSets() {
    try {
        const response = await fetch('/api/puzzle-sets');
        const data = await response.json();

        const container = document.getElementById('puzzleSetsList');
        container.innerHTML = '';

        if (data.sets.length === 0) {
            container.innerHTML = '<p style="color: #666;">Brak zestawów. Stwórz pierwszy zestaw.</p>';
            return;
        }

        data.sets.forEach(set => {
            const card = document.createElement('div');
            card.className = 'puzzle-set-card';
            card.innerHTML = `
                <h4>${set.name}</h4>
                <p>${set.description}</p>
                <p style="color: #999; font-size: 12px;">Liczba haseł: ${set.puzzle_count}</p>
            `;
            card.onclick = () => selectPuzzleSet(set.filename);
            container.appendChild(card);
        });
    } catch (error) {
        console.error('Błąd podczas wczytywania zestawów:', error);
    }
}

function showCreatePuzzleForm() {
    document.getElementById('setupSection').style.display = 'none';
    document.getElementById('createPuzzleSection').style.display = 'block';
}

function cancelPuzzleCreation() {
    document.getElementById('setupSection').style.display = 'block';
    document.getElementById('createPuzzleSection').style.display = 'none';
}

function addPuzzleInput() {
    const container = document.getElementById('puzzlesInputs');
    const div = document.createElement('div');
    div.className = 'puzzle-input-row';
    div.innerHTML = `
        <div class="puzzle-input">
            <label>Kategoria</label>
            <input type="text" placeholder="np. Film, Cytat, Miasto" class="puzzle-category">
        </div>
        <div class="puzzle-input">
            <label>Hasło</label>
            <input type="text" placeholder="Wpisz hasło do odgadnięcia" class="puzzle-phrase">
        </div>
        <button class="btn-remove-puzzle" onclick="removePuzzleInput(this)" title="Usuń hasło">✕</button>
    `;
    container.appendChild(div);
}

function removePuzzleInput(button) {
    const row = button.closest('.puzzle-input-row');
    const container = document.getElementById('puzzlesInputs');

    // Nie usuwaj jeśli to jedyny wiersz
    if (container.children.length > 1) {
        row.remove();
    } else {
        alert('Musi pozostać przynajmniej jedno pole na hasło!');
    }
}

async function savePuzzleSet() {
    const filename = document.getElementById('setFilename').value.trim();
    const name = document.getElementById('setName').value.trim();
    const description = document.getElementById('setDescription').value.trim();

    if (!filename || !name) {
        alert('Wypełnij nazwę pliku i nazwę zestawu!');
        return;
    }

    const puzzleRows = document.querySelectorAll('.puzzle-input-row');
    const puzzles = [];

    puzzleRows.forEach(row => {
        const category = row.querySelector('.puzzle-category').value.trim();
        const phrase = row.querySelector('.puzzle-phrase').value.trim();

        if (category && phrase) {
            puzzles.push({ category, phrase });
        }
    });

    if (puzzles.length === 0) {
        alert('Dodaj przynajmniej jedno hasło!');
        return;
    }

    const response = await fetch('/api/puzzle-sets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filename, name, description, puzzles })
    });

    if (response.ok) {
        alert('Zestaw utworzony pomyślnie!');
        cancelPuzzleCreation();
        loadPuzzleSets();
    } else {
        alert('Błąd podczas tworzenia zestawu!');
    }
}

async function selectPuzzleSet(filename) {
    try {
        const response = await fetch('/api/game/start', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ puzzle_set: filename })
        });

        if (response.ok) {
            const data = await response.json();
            startGameUI(data);
        } else {
            console.error('Błąd podczas rozpoczynania gry, status:', response.status);
            alert('Nie udało się rozpocząć gry. Spróbuj ponownie.');
        }
    } catch (error) {
        console.error('Błąd podczas rozpoczynania gry:', error);
        alert('Wystąpił błąd podczas rozpoczynania gry.');
    }
}

// === INTERFEJS GRY ===
function startGameUI(data) {
    document.getElementById('setupSection').style.display = 'none';
    document.getElementById('gameSection').style.display = 'block';

    currentGameState = data;
    updateGameUI();
    createAlphabet();
}

async function checkForSavedGame() {
    const response = await fetch('/api/game/state');
    const data = await response.json();

    if (data.game_started) {
        // Pokaż opcję wznowienia gry
        document.getElementById('resumeGameNotification').style.display = 'block';
        document.getElementById('setupSection').style.display = 'none';
    }
}

async function resumeGame() {
    const response = await fetch('/api/game/state');
    const data = await response.json();

    if (data.game_started) {
        currentGameState = data;
        document.getElementById('resumeGameNotification').style.display = 'none';
        document.getElementById('setupSection').style.display = 'none';
        document.getElementById('gameSection').style.display = 'block';
        updateGameUI();
        createAlphabet();
    }
}

async function startNewGame() {
    const confirm = window.confirm('Czy na pewno chcesz rozpocząć nową grę? Poprzednia rozgrywka zostanie utracona.');

    if (confirm) {
        await fetch('/api/game/reset', { method: 'POST' });
        document.getElementById('resumeGameNotification').style.display = 'none';
        document.getElementById('setupSection').style.display = 'block';
        players = [];
        updatePlayersList();
    }
}

async function exitToMainMenu() {
    const confirm = window.confirm('Czy na pewno chcesz wrócić do menu głównego? Gra zostanie zapisana.');

    if (confirm) {
        document.getElementById('gameSection').style.display = 'none';
        document.getElementById('resumeGameNotification').style.display = 'block';
    }
}

function endGameNow() {
    const confirm = window.confirm('Czy na pewno chcesz zakończyć grę i zobaczyć wyniki? Nie będzie można wrócić do rozgrywki.');

    if (confirm) {
        showLeaderboard();
    }
}

function updateGameUI() {
    if (!currentGameState || !currentGameState.current_puzzle) {
        showLeaderboard();
        return;
    }

    const puzzle = currentGameState.current_puzzle;

    // Aktualizuj kategorie i licznik
    document.getElementById('categoryDisplay').textContent = puzzle.category;
    document.getElementById('puzzleCounter').textContent =
        `${puzzle.puzzle_number}/${puzzle.total_puzzles}`;

    // Rysuj planszę z hasłem
    drawPuzzleBoard(puzzle.display_chars);

    // Aktualizuj listę graczy
    updatePlayersDisplay();

    // Aktualizuj alfabet
    updateAlphabet();

    // Sprawdź czy hasło zostało w pełni odkryte
    checkIfPuzzleSolved();
}

function checkIfPuzzleSolved() {
    if (!currentGameState || !currentGameState.current_puzzle) return;

    const chars = currentGameState.current_puzzle.display_chars;
    const allRevealed = chars.every(c => c.revealed || !c.char.match(/[A-ZĄĆĘŁŃÓŚŹŻ]/i));

    const nextBtn = document.getElementById('nextPuzzleBtn');
    if (allRevealed) {
        nextBtn.style.display = 'block';
    } else {
        nextBtn.style.display = 'none';
    }
}

function drawPuzzleBoard(chars) {
    const board = document.getElementById('puzzleBoard');
    board.innerHTML = '';

    const MAX_CHARS_PER_LINE = 18;

    // Najpierw parsuj chars na tablicę słów
    let words = [];
    let currentWord = [];

    chars.forEach((charData) => {
        if (charData.char === ' ') {
            if (currentWord.length > 0) {
                words.push(currentWord);
                currentWord = [];
            }
        } else {
            currentWord.push(charData);
        }
    });

    // Dodaj ostatnie słowo
    if (currentWord.length > 0) {
        words.push(currentWord);
    }

    // Teraz grupuj słowa w wiersze (max 18 znaków na wiersz)
    let rows = [];
    let currentRow = [];
    let currentRowLength = 0;

    words.forEach((word) => {
        const wordLength = word.length;

        // Jeśli dodanie tego słowa przekroczy limit, zacznij nowy wiersz
        // Uwzględnij spację między słowami (jeśli to nie pierwsze słowo w wierszu)
        const spaceNeeded = currentRow.length > 0 ? 1 : 0;

        if (currentRowLength + spaceNeeded + wordLength > MAX_CHARS_PER_LINE && currentRow.length > 0) {
            // Zapisz bieżący wiersz i zacznij nowy
            rows.push(currentRow);
            currentRow = [word];
            currentRowLength = wordLength;
        } else {
            // Dodaj słowo do bieżącego wiersza
            currentRow.push(word);
            currentRowLength += spaceNeeded + wordLength;
        }
    });

    // Dodaj ostatni wiersz
    if (currentRow.length > 0) {
        rows.push(currentRow);
    }

    // Renderuj wiersze
    rows.forEach((rowWords) => {
        const rowDiv = document.createElement('div');
        rowDiv.className = 'row-group';

        rowWords.forEach((word) => {
            const wordDiv = document.createElement('div');
            wordDiv.className = 'word-group';

            word.forEach((charData) => {
                const box = document.createElement('div');
                box.className = 'letter-box';

                if (charData.revealed) {
                    box.textContent = charData.char;
                    box.className += ' revealed';
                }

                wordDiv.appendChild(box);
            });

            rowDiv.appendChild(wordDiv);
        });

        board.appendChild(rowDiv);
    });
}

function updatePlayersDisplay() {
    const container = document.getElementById('playersDisplay');
    container.innerHTML = '';

    currentGameState.players.forEach((player, index) => {
        const card = document.createElement('div');
        card.className = 'player-card';

        if (index === currentGameState.current_player_index) {
            card.classList.add('active');
        }

        card.innerHTML = `
            <div class="name">${player.name}</div>
            <div class="points">${player.points} pkt</div>
        `;

        container.appendChild(card);
    });

    // Aktualizuj aktualnego gracza
    const currentPlayer = currentGameState.players[currentGameState.current_player_index];
    document.getElementById('currentPlayerName').textContent = currentPlayer.name;
}

function createAlphabet() {
    const container = document.getElementById('alphabetButtons');
    container.innerHTML = '';

    POLISH_ALPHABET.forEach(letter => {
        const btn = document.createElement('button');
        btn.className = 'letter-btn';
        btn.textContent = letter;
        btn.onclick = () => guessLetter(letter);
        btn.dataset.letter = letter;
        container.appendChild(btn);
    });

    updateAlphabet();
}

function updateAlphabet() {
    if (!currentGameState) return;

    const buttons = document.querySelectorAll('.letter-btn');
    buttons.forEach(btn => {
        const letter = btn.dataset.letter;
        btn.disabled = currentGameState.guessed_letters.includes(letter);
    });
}

async function guessLetter(letter) {
    const response = await fetch('/api/game/guess-letter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ letter })
    });

    const data = await response.json();

    if (response.ok) {
        currentGameState = {
            ...currentGameState,
            current_player_index: data.current_player_index,
            current_puzzle: data.current_puzzle,
            players: data.players,
            guessed_letters: [...currentGameState.guessed_letters, letter]
        };

        if (data.letter_found) {
            const points = data.letter_count;
            const plural = points === 1 ? 'punkt' : (points > 1 && points < 5 ? 'punkty' : 'punktów');
            showNotification(`Dobrze! Litera występuje ${points}× w haśle! +${points} ${plural}`, 'success');
        } else {
            showNotification('Niestety, nie ma takiej litery.', 'error');
        }

        updateGameUI();
    }
}

async function skipPlayer() {
    const response = await fetch('/api/game/next-player', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
    });

    const data = await response.json();

    if (response.ok) {
        currentGameState.current_player_index = data.current_player_index;
        updateGameUI();
    }
}

// === ZGADYWANIE HASŁA ===
function showGuessPhraseDialog() {
    document.getElementById('guessPhraseDialog').style.display = 'flex';
    document.getElementById('phraseGuessInput').value = '';
    document.getElementById('phraseGuessInput').focus();
}

function closeGuessPhraseDialog() {
    document.getElementById('guessPhraseDialog').style.display = 'none';
}

async function submitPhraseGuess() {
    const phrase = document.getElementById('phraseGuessInput').value.trim();

    if (!phrase) return;

    const response = await fetch('/api/game/guess-phrase', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phrase })
    });

    const data = await response.json();

    closeGuessPhraseDialog();

    if (data.correct) {
        showNotification('Gratulacje! Hasło odgadnięte! +10 punktów!', 'success');
        currentGameState.players = data.players;

        if (data.game_finished) {
            showLeaderboard();
        } else {
            currentGameState.current_puzzle = data.current_puzzle;
            currentGameState.guessed_letters = [];
            updateGameUI();
        }
    } else {
        showNotification('Niestety, to nie to hasło. Tracisz kolejkę!', 'error');
        currentGameState.current_player_index = data.current_player_index;
        updateGameUI();
    }
}

// === POPRAWIANIE PUNKTÓW ===
function showPointsAdjustment() {
    const dialog = document.getElementById('pointsDialog');
    const list = document.getElementById('pointsAdjustmentList');

    list.innerHTML = '';

    currentGameState.players.forEach((player, index) => {
        const div = document.createElement('div');
        div.className = 'player-adjustment';
        div.innerHTML = `
            <span><strong>${player.name}</strong>: ${player.points} pkt</span>
            <div>
                <button class="btn-subtract" onclick="adjustPoints(${index}, -1)">-1</button>
                <button class="btn-add" onclick="adjustPoints(${index}, 1)">+1</button>
            </div>
        `;
        list.appendChild(div);
    });

    dialog.style.display = 'flex';
}

function closePointsDialog() {
    document.getElementById('pointsDialog').style.display = 'none';
}

async function adjustPoints(playerIndex, change) {
    const response = await fetch('/api/game/adjust-points', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ player_index: playerIndex, points_change: change })
    });

    const data = await response.json();

    if (response.ok) {
        currentGameState.players = data.players;
        showPointsAdjustment(); // Odśwież dialog
        updatePlayersDisplay(); // Odśwież główny widok
    }
}

// === PRZEJŚCIE DO NASTĘPNEGO HASŁA ===
async function goToNextPuzzle() {
    const response = await fetch('/api/game/solve-puzzle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
    });

    const data = await response.json();

    if (response.ok) {
        showNotification('Hasło rozwiązane! +10 punktów! Przechodzimy dalej!', 'success');
        currentGameState.players = data.players;

        if (data.game_finished) {
            showLeaderboard();
        } else {
            currentGameState.current_puzzle = data.current_puzzle;
            currentGameState.guessed_letters = [];
            updateGameUI();
        }
    }
}

// === LEADERBOARD ===
function showLeaderboard() {
    document.getElementById('gameSection').style.display = 'none';
    document.getElementById('leaderboardSection').style.display = 'block';

    const container = document.getElementById('leaderboardDisplay');
    container.innerHTML = '';

    // Sortuj graczy po punktach
    const sortedPlayers = [...currentGameState.players].sort((a, b) => b.points - a.points);

    sortedPlayers.forEach((player, index) => {
        const div = document.createElement('div');
        div.className = 'leaderboard-item';

        if (index === 0) div.classList.add('first');
        else if (index === 1) div.classList.add('second');
        else if (index === 2) div.classList.add('third');

        const medal = index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : '';

        div.innerHTML = `
            <span>${medal} ${player.name}</span>
            <span><strong>${player.points}</strong> pkt</span>
        `;

        container.appendChild(div);
    });
}

async function resetGame() {
    const confirm = window.confirm('Czy na pewno chcesz rozpocząć nową grę?');

    if (confirm) {
        await fetch('/api/game/reset', { method: 'POST' });
        location.reload();
    }
}

// === POWIADOMIENIA ===
function showNotification(message, type) {
    // Prosta implementacja powiadomień
    const existingNotif = document.querySelector('.notification');
    if (existingNotif) existingNotif.remove();

    const notif = document.createElement('div');
    notif.className = 'notification';
    notif.textContent = message;
    notif.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 20px 30px;
        background: ${type === 'success' ? '#27ae60' : '#e74c3c'};
        color: white;
        border-radius: 10px;
        box-shadow: 0 5px 15px rgba(0,0,0,0.3);
        font-size: 18px;
        z-index: 2000;
        animation: slideIn 0.3s;
    `;

    document.body.appendChild(notif);

    setTimeout(() => {
        notif.style.animation = 'slideOut 0.3s';
        setTimeout(() => notif.remove(), 300);
    }, 3000);
}

// Obsługa Enter w inputach
document.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        const activeElement = document.activeElement;

        if (activeElement.id === 'playerNameInput') {
            addPlayer();
        } else if (activeElement.id === 'phraseGuessInput') {
            submitPhraseGuess();
        }
    }
});
