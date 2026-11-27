#include <atcoder/fenwicktree>
#include <cstdio>

int main() {
    int n, q;
    std::scanf("%d%d", &n, &q);
    atcoder::fenwick_tree<long long> sums(n);
    for (int i = 0; i < n; ++i) {
        int value;
        std::scanf("%d", &value);
        sums.add(i, value);
    }
    while (q--) {
        int type, a, b;
        std::scanf("%d%d%d", &type, &a, &b);
        if (type == 0) {
            sums.add(a, b);
        } else {
            // ACL の sum(l, r) は右端 r を含まない。
            std::printf("%lld\n", sums.sum(a, b));
        }
    }
}
