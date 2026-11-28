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

int minimum(int a, int b) { return min(a, b); }
// 空区間との結合で最小値が変わらないようにする。
int empty_minimum() { return numeric_limits<int>::max(); }

int main() {
  FAST_IO

  int n, q;
  scanf("%d%d", &n, &q);
  vector<int> values(n);
  for (int& x : values) scanf("%d", &x);
  atcoder::segtree<int, minimum, empty_minimum> tree(values);
  while (q--) {
    int l, r;
    scanf("%d%d", &l, &r);
    printf("%d\n", tree.prod(l, r));
  }
}
