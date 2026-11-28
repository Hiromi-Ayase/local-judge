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
  // prefix[i] は先頭 i 個の和。合計は 32 ビットを超えることがある。
  vector<i64> prefix(n + 1, 0);
  for (int i = 0; i < n; ++i) {
    int value;
    scanf("%d", &value);
    prefix[i + 1] = prefix[i] + value;
  }
  for (int i = 0; i < q; ++i) {
    int left, right;
    scanf("%d%d", &left, &right);
    printf("%lld\n", prefix[right] - prefix[left]);
  }
}
