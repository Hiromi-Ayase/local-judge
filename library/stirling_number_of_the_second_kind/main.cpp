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

  int n;
  scanf("%d", &n);
  Modint factorial = 1;
  for (int i = 1; i <= n; ++i) factorial *= i;
  vector<Modint> inv_fact(n + 1);
  inv_fact[n] = factorial.inv();
  for (int i = n; i >= 1; --i) inv_fact[i - 1] = inv_fact[i] * i;

  // k 個すべての箱を使う割り当てを包除原理で数え、箱の順序 k! を除く。
  // S(n,k) = sum_{i=0}^k (i^n / i!) * ((-1)^(k-i) / (k-i)!)
  vector<Modint> a(n + 1), b(n + 1);
  for (int i = 0; i <= n; ++i) {
    a[i] = Modint(i).pow(n) * inv_fact[i];
    b[i] = i % 2 ? -inv_fact[i] : inv_fact[i];
  }
  auto result = atcoder::convolution(a, b);
  for (int k = 0; k <= n; ++k) printf("%d%c", result[k].val(), k == n ? '\n' : ' ');
}
