#include <atcoder/convolution>
#include <cstdio>
#include <vector>

using Mint = atcoder::modint998244353;

int main() {
    int n;
    std::scanf("%d", &n);
    Mint factorial = 1;
    for (int i = 1; i <= n; ++i) factorial *= i;
    std::vector<Mint> inv_fact(n + 1);
    inv_fact[n] = factorial.inv();
    for (int i = n; i >= 1; --i) inv_fact[i - 1] = inv_fact[i] * i;

    // k 個すべての箱を使う割り当てを包除原理で数え、箱の順序 k! を除く。
    // S(n,k) = sum_{i=0}^k (i^n / i!) * ((-1)^(k-i) / (k-i)!)
    std::vector<Mint> a(n + 1), b(n + 1);
    for (int i = 0; i <= n; ++i) {
        a[i] = Mint(i).pow(n) * inv_fact[i];
        b[i] = i % 2 ? -inv_fact[i] : inv_fact[i];
    }
    auto result = atcoder::convolution(a, b);
    for (int k = 0; k <= n; ++k)
        std::printf("%d%c", result[k].val(), k == n ? '\n' : ' ');
}
