#include <atcoder/segtree>
#include <algorithm>
#include <cstdio>
#include <limits>
#include <vector>

int minimum(int a, int b) { return std::min(a, b); }
// 空区間との結合で最小値が変わらないようにする。
int identity() { return std::numeric_limits<int>::max(); }

int main() {
    int n, q;
    std::scanf("%d%d", &n, &q);
    std::vector<int> values(n);
    for (int& x : values) std::scanf("%d", &x);
    atcoder::segtree<int, minimum, identity> tree(values);
    while (q--) {
        int l, r;
        std::scanf("%d%d", &l, &r);
        std::printf("%d\n", tree.prod(l, r));
    }
}
