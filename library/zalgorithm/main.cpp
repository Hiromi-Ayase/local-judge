#include <atcoder/string>
#include <cstdio>
#include <iostream>
#include <string>

int main() {
    std::string text;
    std::cin >> text;
    // z[i] は文字列全体と i 文字目から始まる接尾辞の共通接頭辞の長さ。
    auto z = atcoder::z_algorithm(text);
    for (int i = 0; i < static_cast<int>(z.size()); ++i) {
        std::printf("%s%d", i == 0 ? "" : " ", z[i]);
    }
    std::puts("");
}
