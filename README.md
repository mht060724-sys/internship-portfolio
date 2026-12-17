# Course Project Portfolio

This repository collects three course projects completed at Shanghai University, focused on programming fundamentals, object-oriented design, computer networking, and data structures & algorithms.

## Projects

### 1. Reversi / Othello Game (C++)

- **Directory:** `othello-cpp/`
- **Highlights:** Console-based human-vs-computer Reversi game; legal-move detection, piece flipping, turn switching, end-game scoring, and a greedy AI with position weights.
- **Design:** `Board`, `Player` (abstract base), `HumanPlayer`, `ComputerPlayer`, and `Game` classes; encapsulation, inheritance, and polymorphism.
- **Extras:** A browser version (`othello.html`) with click-to-play, undo, and three AI levels; design document, user manual, Makefile, and self-test.
- **Build:** `g++ -std=c++11 -g -Wall -o othello main.cpp Board.cpp Player.cpp Game.cpp`

### 2. Network Protocol Analyzer (Python)

- **Directory:** `network-protocol-analyzer/`
- **Highlights:** GUI-based packet sniffer that captures Ethernet frames in real time, parses Ethernet / IPv4 / ICMP headers, filters by MAC or IP address, and displays packet details.
- **Stack:** Python 3.8+, Scapy, Tkinter, `queue.Queue`, background capture thread.
- **Testing:** `test_parse.py` contains 29 automated checks for parsing and filtering logic.
- **Run:** `pip install scapy` then `python sniffer.py` (administrator / sudo required for packet capture).

### 3. Zhixu Smart Teaching System (React + TypeScript)

- **Directory:** `zhixu-smart-teaching-system/`
- **Highlights:** Visual teaching-management platform covering teacher assignment, score entry, homework review, attendance, student records, awards & competitions, teaching evaluation, notifications, and a dashboard. Sample scale: 84 students, 12 teachers, 4 courses, 336 score records.
- **Data structures & algorithms:** A 211-bucket hash table (djb2) for exact lookup, a suffix Trie for fuzzy search, in-place heapsort driven by an injected comparator for four ranking boards, a min-heap priority queue for attention items, and a circular queue for notification delivery — all wired into real pages and exposed on an "Algorithms & Data" page with live benchmarks.
- **Stack:** React 19, TypeScript, Vite 8; pure front end with `localStorage` persistence and CSV/JSON export.
- **Try it:** open `zhixu-smart-teaching-system/demo.html` in a browser (self-contained single-file offline build, no toolchain needed).
- **Dev:** `npm install` then `npm run dev`; smoke test via `npm run verify` (Playwright); design report in `docs/course-design-report.md`.

## Notes

These projects were completed as course team projects. Source code, design documents, test scripts, and screenshots are preserved as submitted. Binary executables were intentionally omitted from this portfolio.
