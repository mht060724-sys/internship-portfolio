#include "Game.h"
#include <cstdlib>

#ifdef _WIN32
#include <windows.h>
#endif

// 程序入口：创建对局并启动主循环
int main() {
#ifdef _WIN32
    // Windows 控制台默认编码是 GBK(936)，而源代码是 UTF-8 编码，
    // 需把控制台切换为 UTF-8(65001)，中文提示才不会乱码
    SetConsoleOutputCP(65001);
    SetConsoleCP(65001);
#endif
    Game game;
    game.run();
    return 0;
}
