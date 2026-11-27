#include <atcoder/convolution>
#include <algorithm>
#include <cstdio>
#include <vector>

using Mint = atcoder::modint998244353;
using Polynomial = std::vector<Mint>;

Polynomial inverse(const Polynomial& f) {
    int n = f.size();
    Polynomial g = {f[0].inv()};
    while (int(g.size()) < n) {
        int m = std::min(n, 2 * int(g.size()));
        Polynomial prefix(f.begin(), f.begin() + m);
        // f*g = 1 + e なら、f*g*(2-f*g) = 1 - e^2。正しい項数が倍になる。
        Polynomial correction = atcoder::convolution(prefix, g);
        correction.resize(m);
        for (Mint& term : correction) term = -term;
        correction[0] += 2;
        g = atcoder::convolution(g, correction);
        g.resize(m);
    }
    return g;
}

int main() {
    int n;
    std::scanf("%d", &n);
    Polynomial f(n);
    for (auto& term : f) {
        int a;
        std::scanf("%d", &a);
        term = a;
    }
    auto g = inverse(f);
    for (int i = 0; i < n; ++i)
        std::printf("%d%c", g[i].val(), i + 1 == n ? '\n' : ' ');
}
