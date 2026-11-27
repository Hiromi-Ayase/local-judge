#include <atcoder/lazysegtree>
#include <atcoder/modint>
#include <cstdio>
#include <vector>

using Mint = atcoder::modint998244353;
struct Segment { Mint sum; int length; };
struct Affine { Mint a, b; };  // x を a*x + b に写す。

Segment combine(Segment l, Segment r) { return {l.sum + r.sum, l.length + r.length}; }
Segment empty_segment() { return {0, 0}; }
Segment apply(Affine f, Segment s) {
    // 区間の各要素に b が足されるので、和には b × 要素数を加える。
    return {f.a * s.sum + f.b * s.length, s.length};
}
Affine compose(Affine f, Affine g) {
    // ACL の composition(f, g) は g の後に f を適用する。
    return {f.a * g.a, f.a * g.b + f.b};
}
Affine identity() { return {1, 0}; }

int main() {
    int n, q;
    std::scanf("%d%d", &n, &q);
    std::vector<Segment> values(n);
    for (auto& s : values) {
        int x;
        std::scanf("%d", &x);
        s = {x, 1};
    }
    atcoder::lazy_segtree<Segment, combine, empty_segment, Affine, apply, compose, identity> tree(values);
    while (q--) {
        int type, l, r;
        std::scanf("%d%d%d", &type, &l, &r);
        if (type == 0) {
            int b, c;
            std::scanf("%d%d", &b, &c);
            tree.apply(l, r, {b, c});
        } else {
            std::printf("%d\n", tree.prod(l, r).sum.val());
        }
    }
}
