#include <bits/stdc++.h>

#include <atcoder/all>
using namespace std;
using i32 = int;
using u32 = unsigned int;
using i64 = long long;
using u64 = unsigned long long;
#define FAST_IO                \
  ios::sync_with_stdio(false); \
  cin.tie(0);
const i64 INF = 1001001001001001001;
using Modint = atcoder::static_modint<998244353>;

struct Segment {
  Modint sum;
  int length;
};
struct Affine {
  Modint a, b;
};  // x を a*x + b に写す。

Segment combine(Segment l, Segment r) { return {l.sum + r.sum, l.length + r.length}; }
Segment empty_segment() { return {0, 0}; }
Segment apply_affine(Affine f, Segment s) {
  // 区間の各要素に b が足されるので、和には b × 要素数を加える。
  return {f.a * s.sum + f.b * s.length, s.length};
}
Affine compose(Affine f, Affine g) {
  // ACL の composition(f, g) は g の後に f を適用する。
  return {f.a * g.a, f.a * g.b + f.b};
}
Affine identity() { return {1, 0}; }

int main() {
  FAST_IO

  int n, q;
  scanf("%d%d", &n, &q);
  vector<Segment> values(n);
  for (auto& s : values) {
    int x;
    scanf("%d", &x);
    s = {x, 1};
  }
  atcoder::lazy_segtree<Segment, combine, empty_segment, Affine, apply_affine, compose, identity>
      tree(values);
  while (q--) {
    int type, l, r;
    scanf("%d%d%d", &type, &l, &r);
    if (type == 0) {
      int b, c;
      scanf("%d%d", &b, &c);
      tree.apply(l, r, {b, c});
    } else {
      printf("%d\n", tree.prod(l, r).sum.val());
    }
  }
}
