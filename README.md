# Koło Fortuny - Gra Webowa

Aplikacja webowa w Pythonie (Flask) do gry w "Koło Fortuny" z automatycznym zapisywaniem stanu gry.

![Python](https://img.shields.io/badge/python-3.8+-blue.svg)
![Flask](https://img.shields.io/badge/flask-3.0.0-green.svg)

**[Szybki Start →](QUICKSTART.md)**

## Funkcjonalności

- **Zarządzanie graczami**: Dodawanie graczy przed rozpoczęciem gry
- **Zestawy haseł**: Tworzenie i wczytywanie zestawów haseł z plików JSON
- **Rozgrywka**:
  - Odgadywanie liter z polskiego alfabetu
  - Zgadywanie całego hasła
  - Automatyczna rotacja graczy
  - System pominięć przy błędnym zgadnięciu całego hasła
- **System punktacji**:
  - +1 punkt za każdą odgadniętą literę
  - +10 punktów za odgadnięcie całego hasła
  - Ręczna korekta punktów graczy
- **Zapis stanu**: Automatyczny zapis stanu gry po każdej akcji
- **Wznowienie gry**: Możliwość kontynuacji po restarcie aplikacji
- **Leaderboard**: Wyświetlanie wyników końcowych

## Instalacja

1. Zainstaluj Pythona (wersja 3.8 lub nowsza)

2. Zainstaluj wymagane biblioteki:
```bash
pip install -r requirements.txt
```

## Uruchomienie

```bash
python app.py
```

Aplikacja będzie dostępna pod adresem: `http://localhost:5000`

## Struktura Projektu

```
konkurs/
├── app.py                      # Główna aplikacja Flask
├── requirements.txt            # Zależności Python
├── Data/                       # Katalog z danymi
│   ├── puzzles/               # Zestawy haseł (JSON)
│   │   └── filmy_przyklad.json
│   └── current_game.json      # Stan aktualnej gry
├── templates/
│   └── index.html             # Główny szablon HTML
└── static/
    ├── style.css              # Style CSS
    └── script.js              # Logika JavaScript
```

## Instrukcja Użycia

### 1. Konfiguracja Gry

1. Otwórz aplikację w przeglądarce
2. Dodaj graczy wpisując ich imiona i klikając "Dodaj"
3. Po dodaniu wszystkich graczy kliknij "Zatwierdź Graczy"
4. Wybierz zestaw haseł z listy lub stwórz nowy

### 2. Tworzenie Zestawu Haseł

1. Kliknij "+ Stwórz Nowy Zestaw"
2. Wypełnij:
   - Nazwę pliku (bez spacji, np. "filmy")
   - Nazwę zestawu (wyświetlana nazwa)
   - Opis zestawu
3. Dodaj hasła z kategoriami
4. Kliknij "Zapisz Zestaw"

### 3. Rozgrywka

- **Zgadywanie liter**: Kliknij literę w alfabecie na dole ekranu
  - Jeśli litera jest w haśle: gracz może kontynuować
  - Jeśli litery nie ma: kolej przechodzi na następnego gracza

- **Zgadywanie całego hasła**:
  - Kliknij "Zgaduję Całe Hasło"
  - Wpisz hasło
  - Poprawna odpowiedź: +10 punktów, następne hasło
  - Błędna odpowiedź: strata kolejki (pominięcie w następnej rundzie)

- **Poprawianie punktów**: Kliknij "Popraw Punkty" aby ręcznie dodać/odjąć punkty

- **Pominięcie gracza**: Kliknij "Pomiń Gracza" aby przejść do następnego

### 4. Koniec Gry

Po odgadnięciu wszystkich haseł wyświetli się leaderboard z rankingiem graczy.

## Format Pliku JSON z Hasłami

```json
{
  "name": "Nazwa Zestawu",
  "description": "Opis zestawu",
  "puzzles": [
    {
      "category": "Kategoria 1",
      "phrase": "Hasło do odgadnięcia"
    },
    {
      "category": "Kategoria 2",
      "phrase": "Kolejne hasło"
    }
  ]
}
```

## Zapis Stanu Gry

Gra automatycznie zapisuje stan po każdej akcji w pliku `Data/current_game.json`. Zawiera:
- Lista graczy i punktów
- Aktualny gracz
- Bieżące hasło
- Odkryte litery
- Pominięci gracze

Po restarcie aplikacji stan gry jest automatycznie wczytywany i można kontynuować rozgrywkę.

## Resetowanie Gry

Aby rozpocząć nową grę, kliknij "Nowa Gra" na ekranie leaderboardu lub ręcznie usuń plik `Data/current_game.json`.

## Technologie

- **Backend**: Python, Flask
- **Frontend**: HTML5, CSS3, JavaScript (Vanilla)
- **Zapis danych**: JSON
- **Alfabet**: Polski (A-Ż, z polskimi znakami)

## Rozwiązywanie Problemów

### Gra nie wczytuje się po restarcie
- Sprawdź czy plik `Data/current_game.json` istnieje i jest poprawny
- Jeśli plik jest uszkodzony, usuń go i rozpocznij nową grę

### Nie ma zestawów haseł
- Stwórz nowy zestaw przez interfejs
- Lub dodaj pliki JSON ręcznie do katalogu `Data/puzzles/`

### Błąd przy uruchamianiu
- Upewnij się że Flask jest zainstalowany: `pip install Flask`
- Sprawdź czy port 5000 jest wolny

## Licencja

Projekt stworzony dla celów edukacyjnych i rozrywkowych przez Marcina Stefanko
