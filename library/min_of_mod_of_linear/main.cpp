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

  int t;
  scanf("%d", &t);
  while (t--) {
    i64 n, m, a, b;
    scanf("%lld%lld%lld%lld", &n, &m, &a, &b);
    i64 base = atcoder::floor_sum(n, m, a, b);
    i64 lo = 0, hi = m - 1;
    while (lo < hi) {
      i64 mid = (lo + hi) / 2;
      // m-1-mid を足すと、元の余りが mid を超える項だけ商が 1 増える。
      i64 greater = atcoder::floor_sum(n, m, a, b + m - 1 - mid) - base;
      if (greater < n)
        hi = mid;
      else
        lo = mid + 1;
    }
    printf("%lld\n", lo);
  }
}
