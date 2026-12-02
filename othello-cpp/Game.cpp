#include "Game.h"
#include <iostream>
#include <cstdio>
using namespace std;

Game::Game() {
    board.init();
    players[0] = new HumanPlayer(BLACK, "玩家");
    players[1] = new ComputerPlayer(WHITE, "计算机");
    current = 0;      // 黑棋先手
}

Game::~Game() {
    delete players[0];
    delete players[1];
}

void Game::switchTurn() {
    current = 1 - current;
}

void Game::run() {
    cout << "=============================================" << endl;
    cout << "          黑 白 棋 对 弈 (人机对战)" << endl;
    cout << "=============================================" << endl;
    cout << "规则: 玩家执黑(X)先手，计算机执白(O)。" << endl;
    cout << "输入落子位置用 列+行 表示，如 d3、e6。" << endl;

    int passStreak = 0;   // 连续跳过计数，连续 2 次跳过则终局

    while (!board.isFull()) {
        vector<Move> moves = board.getLegalMoves(players[current]->getDisc());

        // 当前一方无合法落子 -> 跳过该回合
        if (moves.empty()) {
            ++passStreak;
            if (passStreak >= 2) break;         // 双方都无法落子，终局
            cout << "\n[" << players[current]->getName() << "] 无合法落子点，跳过本回合。" << endl;
            switchTurn();
            continue;
        }
        passStreak = 0;

        // 绘制棋盘（把当前方的合法落子点标为 *）
        board.display(moves);
        cout << "当前比分  黑X:" << board.count(BLACK)
             << "  白O:" << board.count(WHITE) << endl;

        // 该玩家走子（多态调用：人或计算机各自的策略）
        Move m = players[current]->getMove(board);
        int flipped = board.placeDisc(m.row, m.col, players[current]->getDisc());

        cout << "[" << players[current]->getName() << "] 在 " << moveToString(m)
             << " 落子，翻转了 " << flipped << " 枚对方棋子。" << endl;

        switchTurn();
    }

    // 终局：输出最终棋盘和结果
    board.display(vector<Move>());
    showResult();
}

void Game::showResult() const {
    int black = board.count(BLACK);
    int white = board.count(WHITE);

    cout << "\n=============================================" << endl;
    cout << "对局结束!  最终比分  黑X:" << black << "  白O:" << white << endl;
    if (black > white)
        cout << ">>> 玩家(黑棋)获胜! <<<" << endl;
    else if (white > black)
        cout << ">>> 计算机(白棋)获胜! <<<" << endl;
    else
        cout << ">>> 双方战平! <<<" << endl;
    cout << "=============================================" << endl;
}
