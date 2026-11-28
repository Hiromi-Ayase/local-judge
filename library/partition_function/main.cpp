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

using Polynomial = vector<Modint>;

Polynomial inverse(const Polynomial& f) {
  int n = f.size();
  Polynomial g = {f[0].inv()};
  while (int(g.size()) < n) {
    int m = min(n, 2 * int(g.size()));
    Polynomial prefix(f.begin(), f.begin() + m);
    // f*g = 1 + e なら、f*g*(2-f*g) = 1 - e^2。正しい項数が倍になる。
    Polynomial correction = atcoder::convolution(prefix, g);
    correction.resize(m);
    for (Modint& term : correction) term = -term;
    correction[0] += 2;
    g = atcoder::convolution(g, correction);
    g.resize(m);
  }
  return g;
}

int main() {
  FAST_IO

  int n;
  scanf("%d", &n);
  // 分割数の母関数は 1 / ((1-x)(1-x^2)... )。
  // 五角数定理により、分母の非零項は k(3k±1)/2 次にだけ現れる。
  Polynomial denominator(n + 1);
  denominator[0] = 1;
  for (int k = 1; k * (3 * k - 1) / 2 <= n; ++k) {
    int left = k * (3 * k - 1) / 2;
    int right = k * (3 * k + 1) / 2;
    Modint sign = k % 2 ? -1 : 1;
    denominator[left] = sign;
    if (right <= n)
      denominator[right] = sign;
  }
  auto partitions = inverse(denominator);
  for (int i = 0; i <= n; ++i) printf("%d%c", partitions[i].val(), i == n ? '\n' : ' ');
}
