#include <atcoder/convolution>
#include <cstdio>
#include <vector>

using Mint = atcoder::modint998244353;
using Polynomial = std::vector<Mint>;

Polynomial every_other(const Polynomial& f, int parity) {
    Polynomial result;
    for (int i = parity; i < int(f.size()); i += 2) result.push_back(f[i]);
    return result;
}

int main() {
    int d;
    long long k;
    std::scanf("%d%lld", &d, &k);
    Polynomial a(d), q(d + 1);
    for (Mint& term : a) {
        int x;
        std::scanf("%d", &x);
        term = x;
    }
    // 数列の母関数を P(x)/Q(x) と表す。Q(x) = 1 - c1*x - ... - cd*x^d。
    q[0] = 1;
    for (int i = 1; i <= d; ++i) {
        int c;
        std::scanf("%d", &c);
        q[i] = -c;
    }
    Polynomial p = atcoder::convolution(a, q);
    p.resize(d);
    while (k > 0) {
        Polynomial reflected = q;
        for (int i = 1; i <= d; i += 2) reflected[i] = -reflected[i];
        // 分母に Q(-x) を掛けると偶数次だけが残る。
        // 分子では k と同じ偶奇の係数を拾い、次数を半分にする。
        p = every_other(atcoder::convolution(p, reflected), k % 2);
        q = every_other(atcoder::convolution(q, reflected), 0);
        k /= 2;
    }
    std::printf("%d\n", (p[0] / q[0]).val());
}
