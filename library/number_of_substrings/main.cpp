#include <atcoder/string>
#include <cstdio>
#include <iostream>
#include <string>

int main() {
    std::string s;
    std::cin >> s;
    const long long n = s.size();
    auto suffixes = atcoder::suffix_array(s);
    auto common = atcoder::lcp_array(s, suffixes);
    // 辞書順に接尾辞を追加する。直前の接尾辞との共通接頭辞だけは既に数えた。
    long long distinct = n * (n + 1) / 2;
    for (int length : common) distinct -= length;
    std::printf("%lld\n", distinct);
}
