#include "Board.h"
#include <cstdio>
using namespace std;

// 8 个扫描方向：上下左右 + 四个斜向
const int Board::DIRS[8][2] = {
    {-1, 0}, {1, 0}, {0, -1}, {0, 1},
    {-1, -1}, {-1, 1}, {1, -1}, {1, 1}
};

Board::Board() {
    init();
}

void Board::init() {
    for (int r = 0; r < BOARD_SIZE; ++r)
        for (int c = 0; c < BOARD_SIZE; ++c)
            cells[r][c] = EMPTY;

    // 标准开局：中间 2x2 交叉摆放
    int m = BOARD_SIZE / 2;
    cells[m - 1][m - 1] = WHITE;
    cells[m][m]         = WHITE;
    cells[m - 1][m]     = BLACK;
    cells[m][m - 1]     = BLACK;
}

bool Board::isInside(int r, int c) const {
    return r >= 0 && r < BOARD_SIZE && c >= 0 && c < BOARD_SIZE;
}

Disc Board::get(int r, int c) const {
    return cells[r][c];
}

// 沿 8 个方向扫描：合法落子的条件是
// 1) 该格为空；2) 至少一个方向上先连着若干对手棋子，末端是己方棋子
bool Board::walkAndFlip(int r, int c, Disc d, bool doFlip) {
    if (cells[r][c] != EMPTY) return false;

    Disc opp = (d == BLACK) ? WHITE : BLACK;
    int total = 0;

    for (int i = 0; i < 8; ++i) {
        int dr = DIRS[i][0], dc = DIRS[i][1];
        int rr = r + dr, cc = c + dc;
        int flipped = 0;

        // 连续吃掉对手棋子
        while (isInside(rr, cc) && cells[rr][cc] == opp) {
            ++flipped;
            rr += dr;
            cc += dc;
        }

        // 末端必须是己方棋子，且中间至少夹了一个对手棋子，该方向才有效
        if (flipped > 0 && isInside(rr, cc) && cells[rr][cc] == d) {
            total += flipped;
            if (doFlip) {
                // 回头把这些对手棋子全部翻成己方颜色
                for (int k = 1; k <= flipped; ++k)
                    cells[r + dr * k][c + dc * k] = d;
            }
        }
    }

    if (doFlip && total > 0) cells[r][c] = d;  // 落下己方棋子
    return total > 0;
}

bool Board::isLegalMove(int r, int c, Disc d) const {
    if (!isInside(r, c)) return false;
    if (cells[r][c] != EMPTY) return false;

    Disc opp = (d == BLACK) ? WHITE : BLACK;
    for (int i = 0; i < 8; ++i) {
        int dr = DIRS[i][0], dc = DIRS[i][1];
        int rr = r + dr, cc = c + dc;
        int flipped = 0;
        while (isInside(rr, cc) && cells[rr][cc] == opp) {
            ++flipped;
            rr += dr;
            cc += dc;
        }
        if (flipped > 0 && isInside(rr, cc) && cells[rr][cc] == d)
            return true;    // 找到一个能夹住对手的方向即可
    }
    return false;
}

int Board::countFlips(int r, int c, Disc d) const {
    if (!isInside(r, c) || cells[r][c] != EMPTY) return 0;

    Disc opp = (d == BLACK) ? WHITE : BLACK;
    int total = 0;
    for (int i = 0; i < 8; ++i) {
        int dr = DIRS[i][0], dc = DIRS[i][1];
        int rr = r + dr, cc = c + dc;
        int flipped = 0;
        while (isInside(rr, cc) && cells[rr][cc] == opp) {
            ++flipped;
            rr += dr;
            cc += dc;
        }
        if (flipped > 0 && isInside(rr, cc) && cells[rr][cc] == d)
            total += flipped;
    }
    return total;
}

vector<Move> Board::getLegalMoves(Disc d) const {
    vector<Move> moves;
    for (int r = 0; r < BOARD_SIZE; ++r)
        for (int c = 0; c < BOARD_SIZE; ++c)
            if (isLegalMove(r, c, d))
                moves.push_back(Move{r, c});
    return moves;
}

int Board::placeDisc(int r, int c, Disc d) {
    // walkAndFlip 同时完成“验证 + 落子 + 翻转”
    Disc opp = (d == BLACK) ? WHITE : BLACK;
    int total = 0;
    if (cells[r][c] != EMPTY) return 0;

    for (int i = 0; i < 8; ++i) {
        int dr = DIRS[i][0], dc = DIRS[i][1];
        int rr = r + dr, cc = c + dc;
        int flipped = 0;
        while (isInside(rr, cc) && cells[rr][cc] == opp) {
            ++flipped;
            rr += dr;
            cc += dc;
        }
        if (flipped > 0 && isInside(rr, cc) && cells[rr][cc] == d) {
            total += flipped;
            for (int k = 1; k <= flipped; ++k)
                cells[r + dr * k][c + dc * k] = d;
        }
    }
    if (total > 0) cells[r][c] = d;
    return total;
}

bool Board::isFull() const {
    for (int r = 0; r < BOARD_SIZE; ++r)
        for (int c = 0; c < BOARD_SIZE; ++c)
            if (cells[r][c] == EMPTY) return false;
    return true;
}

int Board::count(Disc d) const {
    int n = 0;
    for (int r = 0; r < BOARD_SIZE; ++r)
        for (int c = 0; c < BOARD_SIZE; ++c)
            if (cells[r][c] == d) ++n;
    return n;
}

void Board::display(const vector<Move>& hints) const {
    printf("\n    ");
    for (int c = 0; c < BOARD_SIZE; ++c) printf("%c ", 'a' + c);   // 列号 a~h
    printf("\n");

    for (int r = 0; r < BOARD_SIZE; ++r) {
        printf("  %d ", r + 1);                              // 行号 1~8
        for (int c = 0; c < BOARD_SIZE; ++c) {
            char ch = '.';
            if (cells[r][c] == BLACK) ch = 'X';
            else if (cells[r][c] == WHITE) ch = 'O';
            else {
                // 空格：若是当前一方的合法落子点，显示 * 提示
                for (size_t k = 0; k < hints.size(); ++k) {
                    if (hints[k].row == r && hints[k].col == c) {
                        ch = '*';
                        break;
                    }
                }
            }
            printf("%c ", ch);
        }
        printf("\n");
    }
    printf("  (X=黑棋/玩家, O=白棋/计算机, *=可落子点)\n");
}

string moveToString(const Move& m) {
    string s;
    s += char('a' + m.col);
    s += char('1' + m.row);
    return s;
}
