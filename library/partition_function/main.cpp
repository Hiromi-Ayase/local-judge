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
    // 分割数の母関数は 1 / ((1-x)(1-x^2)... )。
    // 五角数定理により、分母の非零項は k(3k±1)/2 次にだけ現れる。
    Polynomial denominator(n + 1);
    denominator[0] = 1;
    for (int k = 1; k * (3 * k - 1) / 2 <= n; ++k) {
        int left = k * (3 * k - 1) / 2;
        int right = k * (3 * k + 1) / 2;
        Mint sign = k % 2 ? -1 : 1;
        denominator[left] = sign;
        if (right <= n) denominator[right] = sign;
    }
    auto partitions = inverse(denominator);
    for (int i = 0; i <= n; ++i)
        std::printf("%d%c", partitions[i].val(), i == n ? '\n' : ' ');
}
