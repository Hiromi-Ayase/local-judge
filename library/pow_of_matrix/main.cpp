#include <atcoder/modint>
#include <cstdio>
#include <vector>

using Mint = atcoder::modint998244353;
using Matrix = std::vector<std::vector<Mint>>;

Matrix multiply(const Matrix& a, const Matrix& b) {
    int n = a.size();
    Matrix c(n, std::vector<Mint>(n));
    for (int i = 0; i < n; ++i)
        for (int k = 0; k < n; ++k) {
            Mint factor = a[i][k];
            if (factor == 0) continue;
            for (int j = 0; j < n; ++j) c[i][j] += factor * b[k][j];
        }
    return c;
}

int main() {
    int n;
    long long exponent;
    std::scanf("%d%lld", &n, &exponent);
    Matrix a(n, std::vector<Mint>(n)), answer(n, std::vector<Mint>(n));
    for (int i = 0; i < n; ++i) {
        answer[i][i] = 1;
        for (auto& entry : a[i]) {
            int x;
            std::scanf("%d", &x);
            entry = x;
        }
    }
    // 下位ビットから調べ、指数に含まれる 2 のべきだけを掛ける。
    while (exponent > 0) {
        if (exponent & 1) answer = multiply(answer, a);
        exponent >>= 1;
        if (exponent) a = multiply(a, a);
    }
    for (const auto& row : answer) {
        for (Mint x : row) std::printf("%d ", x.val());
        std::puts("");
    }
}
