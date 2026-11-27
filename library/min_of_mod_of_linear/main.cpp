#include <atcoder/math>
#include <cstdio>

int main() {
    int t;
    std::scanf("%d", &t);
    while (t--) {
        long long n, m, a, b;
        std::scanf("%lld%lld%lld%lld", &n, &m, &a, &b);
        long long base = atcoder::floor_sum(n, m, a, b);
        long long lo = 0, hi = m - 1;
        while (lo < hi) {
            long long mid = (lo + hi) / 2;
            // m-1-mid を足すと、元の余りが mid を超える項だけ商が 1 増える。
            long long greater = atcoder::floor_sum(n, m, a, b + m - 1 - mid) - base;
            if (greater < n) hi = mid;
            else lo = mid + 1;
        }
        std::printf("%lld\n", lo);
    }
}
