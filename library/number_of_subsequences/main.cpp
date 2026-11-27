#include <atcoder/modint>
#include <cstdio>
#include <unordered_map>

using Mint = atcoder::modint998244353;

int main() {
    int n;
    std::scanf("%d", &n);
    Mint total = 1; // 空列を含む部分列の種類数
    std::unordered_map<int, Mint> ending;
    for (int i = 0; i < n; ++i) {
        int x;
        std::scanf("%d", &x);
        // どの部分列にも x を付けられる。以前から x で終わるものは重複する。
        Mint before = total;
        total += before - ending[x];
        ending[x] = before;
    }
    std::printf("%d\n", (total - 1).val());
}
