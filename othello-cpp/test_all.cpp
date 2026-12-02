// 自动对弈自测程序：双方都由 AI 执子，验证主循环能正常走到终局
#include "Board.h"
#include "Player.h"
#include <iostream>
#include <cstdlib>
#include <ctime>

int main() {
    srand((unsigned)time(NULL));
    Board b;
    b.init();
    ComputerPlayer black(BLACK, "AI黑");
    ComputerPlayer white(WHITE, "AI白");
    Player* ps[2] = { &black, &white };
    int cur = 0, passStreak = 0, steps = 0;

    while (!b.isFull()) {
        if (++steps > 1000) { std::cout << "错误: 循环未终止!" << std::endl; return 1; }
        std::vector<Move> mv = b.getLegalMoves(ps[cur]->getDisc());
        if (mv.empty()) {
            if (++passStreak >= 2) break;
            cur = 1 - cur;
            continue;
        }
        passStreak = 0;
        Move m = ps[cur]->getMove(b);
        b.placeDisc(m.row, m.col, ps[cur]->getDisc());
        cur = 1 - cur;
    }
    int blackN = b.count(BLACK), whiteN = b.count(WHITE);
    std::cout << "对弈步数: " << steps
              << "  终局 黑:" << blackN << " 白:" << whiteN
              << "  总子数:" << blackN + whiteN << std::endl;
    if (blackN + whiteN != 64) { std::cout << "错误: 总子数不为64!" << std::endl; return 1; }
    std::cout << "自测通过。" << std::endl;
    return 0;
}
