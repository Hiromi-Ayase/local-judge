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

int main() {
  FAST_IO

  int n, q;
  scanf("%d%d", &n, &q);
  atcoder::fenwick_tree<i64> sums(n);
  for (int i = 0; i < n; ++i) {
    int value;
    scanf("%d", &value);
    sums.add(i, value);
  }
  while (q--) {
    int type, a, b;
    scanf("%d%d%d", &type, &a, &b);
    if (type == 0) {
      sums.add(a, b);
    } else {
      // ACL の sum(l, r) は右端 r を含まない。
      printf("%lld\n", sums.sum(a, b));
    }
  }
}
