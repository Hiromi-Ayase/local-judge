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

Polynomial every_other(const Polynomial& f, int parity) {
  Polynomial result;
  for (int i = parity; i < int(f.size()); i += 2) result.push_back(f[i]);
  return result;
}

int main() {
  FAST_IO

  int d;
  i64 k;
  scanf("%d%lld", &d, &k);
  Polynomial a(d), q(d + 1);
  for (Modint& term : a) {
    int x;
    scanf("%d", &x);
    term = x;
  }
  // 数列の母関数を P(x)/Q(x) と表す。Q(x) = 1 - c1*x - ... - cd*x^d。
  q[0] = 1;
  for (int i = 1; i <= d; ++i) {
    int c;
    scanf("%d", &c);
    q[i] = -c;
  }
  Polynomial p = atcoder::convolution(a, q);
  p.resize(d);
  while (k > 0) {
    Polynomial reflected = q;
    for (int i = 1; i <= d; i += 2) reflected[i] = -reflected[i];
    // 分母に Q(-x) を掛けると偶数次だけが残る。
    // 分子では k と同じ偶奇の係数を拾い、次数を半分にする。
    p = every_other(atcoder::convolution(p, reflected), k % 2);
    q = every_other(atcoder::convolution(q, reflected), 0);
    k /= 2;
  }
  printf("%d\n", (p[0] / q[0]).val());
}
