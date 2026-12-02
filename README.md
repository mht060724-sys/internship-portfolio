# Course Project Portfolio

This repository collects two course projects completed at Shanghai University, focused on programming fundamentals, object-oriented design, and computer networking.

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

## Notes

These projects were completed as course team projects. Source code, design documents, test scripts, and screenshots are preserved as submitted. Binary executables were intentionally omitted from this portfolio.
