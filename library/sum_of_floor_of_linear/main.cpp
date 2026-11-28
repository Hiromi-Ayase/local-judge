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

  int tests;
  scanf("%d", &tests);
  while (tests--) {
    i64 n, m, a, b;
    scanf("%lld%lld%lld%lld", &n, &m, &a, &b);
    // i = 0, ..., n-1 について (a*i + b) / m の床関数の和を返す。
    printf("%lld\n", atcoder::floor_sum(n, m, a, b));
  }
}
