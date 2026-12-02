#include "Player.h"
#include <iostream>
#include <sstream>
#include <cstdlib>
#include <cctype>
using namespace std;

// ---------- 基类 ----------

Player::Player(Disc d, const string& name) : disc(d), name(name) {}

Disc Player::getDisc() const { return disc; }

string Player::getName() const { return name; }

// ---------- 人类玩家 ----------

HumanPlayer::HumanPlayer(Disc d, const string& name) : Player(d, name) {}

// 解析输入：支持 "d3"、"3d"、"d 3"、"3 d" 等格式，返回是否解析成功
static bool parseMove(const string& line, int& r, int& c) {
    int col = -1, row = -1;
    for (size_t i = 0; i < line.size(); ++i) {
        char ch = line[i];
        if (isalpha((unsigned char)ch) && col == -1) {
            char lower = (char)tolower((unsigned char)ch);
            if (lower >= 'a' && lower <= 'a' + BOARD_SIZE - 1) col = lower - 'a';
        } else if (isdigit((unsigned char)ch) && row == -1) {
            int d = ch - '0';
            if (d >= 1 && d <= BOARD_SIZE) row = d - 1;
        }
    }
    if (row == -1 || col == -1) return false;
    r = row;
    c = col;
    return true;
}

Move HumanPlayer::getMove(const Board& board) {
    while (true) {
        cout << "轮到[" << name << "]（执" << (disc == BLACK ? "黑X" : "白O")
             << "），请输入落子位置（如 d3）: " << flush;

        string line;
        if (!getline(cin, line)) {
            // 输入流结束（如管道输入用完）：干净退出
            cout << "\n输入结束，游戏退出。" << endl;
            exit(0);
        }

        // 去掉首尾空白
        size_t b = line.find_first_not_of(" \t\r\n");
        if (b == string::npos) continue;
        size_t e = line.find_last_not_of(" \t\r\n");
        line = line.substr(b, e - b + 1);

        int r, c;
        if (!parseMove(line, r, c)) {
            cout << "输入格式错误，请按 \"列行\" 格式输入，示例: d3" << endl;
            continue;
        }
        if (!board.isLegalMove(r, c, disc)) {
            cout << "(" << char('a' + c) << (r + 1)
                 << ") 不是合法落子点，必须至少翻转一枚对方棋子，请重试。" << endl;
            continue;
        }
        return Move{r, c};
    }
}

// ---------- 计算机玩家 ----------

// 位置权重表：角最值钱(100)，角旁边是危险位(负)，边线次优
const int ComputerPlayer::WEIGHT[BOARD_SIZE][BOARD_SIZE] = {
    { 100, -20,  10,   5,   5,  10, -20, 100 },
    { -20, -50,  -2,  -2,  -2,  -2, -50, -20 },
    {  10,  -2,  -1,  -1,  -1,  -1,  -2,  10 },
    {   5,  -2,  -1,  -1,  -1,  -1,  -2,   5 },
    {   5,  -2,  -1,  -1,  -1,  -1,  -2,   5 },
    {  10,  -2,  -1,  -1,  -1,  -1,  -2,  10 },
    { -20, -50,  -2,  -2,  -2,  -2, -50, -20 },
    { 100, -20,  10,   5,   5,  10, -20, 100 }
};

ComputerPlayer::ComputerPlayer(Disc d, const string& name) : Player(d, name) {}

// 贪心策略：对每个合法落子点打分 = 位置权重 + 2 x 翻转棋子数，取最高分
Move ComputerPlayer::chooseBest(const Board& board, const vector<Move>& moves) const {
    Move best = moves[0];
    int bestScore = -1 << 30;

    for (size_t i = 0; i < moves.size(); ++i) {
        int flips = board.countFlips(moves[i].row, moves[i].col, disc);
        int score = WEIGHT[moves[i].row][moves[i].col] + flips * 2;
        if (score > bestScore) {
            bestScore = score;
            best = moves[i];
        }
    }
    return best;
}

Move ComputerPlayer::getMove(const Board& board) {
    vector<Move> moves = board.getLegalMoves(disc);
    // 调用方保证 moves 非空才会调用此函数
    Move m = chooseBest(board, moves);
    cout << "[" << name << "]（执" << (disc == BLACK ? "黑X" : "白O")
         << "）落子于 " << moveToString(m) << endl;
    return m;
}
