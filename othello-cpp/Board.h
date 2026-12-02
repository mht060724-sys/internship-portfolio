#ifndef BOARD_H
#define BOARD_H

#include <vector>
#include <string>

// 棋盘尺寸（黑白棋标准为 8x8）
const int BOARD_SIZE = 8;

// 棋子状态：空 / 黑棋 / 白棋
enum Disc { EMPTY = 0, BLACK = 1, WHITE = 2 };

// 一步棋的坐标（0 起始下标）
struct Move {
    int row;
    int col;
};

// 棋盘类：负责维护棋盘状态、判断合法落子、落子翻转、绘制棋盘、统计比分
class Board {
public:
    Board();                 // 构造：初始化为空棋盘
    void init();             // 摆放黑白棋标准开局（中间 4 子）
    void display(const std::vector<Move>& hints) const;  // 绘制棋盘，hints 为提示落子点
    bool isInside(int r, int c) const;                   // 坐标是否在棋盘内
    bool isLegalMove(int r, int c, Disc d) const;        // 判断 (r,c) 对 d 是否合法
    std::vector<Move> getLegalMoves(Disc d) const;       // 求出 d 的所有合法落子点
    int placeDisc(int r, int c, Disc d);                 // 落子并翻转，返回翻转的棋子数
    int countFlips(int r, int c, Disc d) const;          // 只统计会翻转多少子（不落子）
    bool isFull() const;                                 // 棋盘是否已下满
    int count(Disc d) const;                             // 统计某色棋子数量
    Disc get(int r, int c) const;                        // 读取某格棋子

private:
    Disc cells[BOARD_SIZE][BOARD_SIZE];               // 棋盘格子
    static const int DIRS[8][2];          // 8 个方向（横、竖、斜）
    bool walkAndFlip(int r, int c, Disc d, bool doFlip); // 沿方向扫描/翻转的公共实现
};

// 坐标显示辅助：行号 1~8，列号 a~h
std::string moveToString(const Move& m);

#endif // BOARD_H
