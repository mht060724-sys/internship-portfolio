#ifndef PLAYER_H
#define PLAYER_H

#include "Board.h"
#include <string>

// 玩家抽象基类：统一"人"和"计算机"的接口（多态）
class Player {
public:
    Player(Disc d, const std::string& name);
    virtual ~Player() {}

    // 纯虚函数：由派生类实现各自的走法策略
    virtual Move getMove(const Board& board) = 0;

    Disc getDisc() const;
    std::string getName() const;

protected:
    Disc disc;              // 该玩家执的棋子颜色
    std::string name;       // 玩家名称（用于提示信息）
};

// 人类玩家：从键盘输入坐标（如 d3），自动校验合法性
class HumanPlayer : public Player {
public:
    HumanPlayer(Disc d, const std::string& name);
    virtual Move getMove(const Board& board);
};

// 计算机玩家：贪心策略 + 位置权重表（角优先，边次之，避免送角）
class ComputerPlayer : public Player {
public:
    ComputerPlayer(Disc d, const std::string& name);
    virtual Move getMove(const Board& board);

private:
    static const int WEIGHT[BOARD_SIZE][BOARD_SIZE];   // 位置权重表
    Move chooseBest(const Board& board, const std::vector<Move>& moves) const;
};

#endif // PLAYER_H
