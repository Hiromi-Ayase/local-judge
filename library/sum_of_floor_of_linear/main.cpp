#include <atcoder/math>
#include <cstdio>

int main() {
    int tests;
    std::scanf("%d", &tests);
    while (tests--) {
        long long n, m, a, b;
        std::scanf("%lld%lld%lld%lld", &n, &m, &a, &b);
        // i = 0, ..., n-1 について (a*i + b) / m の床関数の和を返す。
        std::printf("%lld\n", atcoder::floor_sum(n, m, a, b));
    }
}
