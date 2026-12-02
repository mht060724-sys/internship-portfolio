#ifndef GAME_H
#define GAME_H

#include "Board.h"
#include "Player.h"

// 对局控制类：负责整个游戏的主循环、轮流走子、判定胜负
class Game {
public:
    Game();          // 构造：初始化棋盘和两名玩家
    ~Game();         // 析构：释放 new 出来的玩家对象
    void run();      // 主循环：直到终局并输出结果

private:
    Board board;             // 对局棋盘
    Player* players[2];      // players[0]=玩家(黑先), players[1]=计算机(白)
    int current;             // 当前行动方下标

    void switchTurn();       // 交换行动权
    void showResult() const; // 终局结算
};

#endif // GAME_H
