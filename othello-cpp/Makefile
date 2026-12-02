# 黑白棋项目 Makefile（openEuler / 鲲鹏 ECS 上直接 make 即可）
CXX      = g++
CXXFLAGS = -std=c++11 -g -Wall
TARGET   = othello
OBJS     = main.o Board.o Player.o Game.o

$(TARGET): $(OBJS)
	$(CXX) $(CXXFLAGS) -o $(TARGET) $(OBJS)

%.o: %.cpp
	$(CXX) $(CXXFLAGS) -c $<

Board.o: Board.h
Player.o: Player.h Board.h
Game.o: Game.h Board.h Player.h

clean:
	rm -f *.o $(TARGET)

.PHONY: clean
