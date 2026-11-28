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

u64 multiply(u64 a, u64 b, u64 mod) { return static_cast<unsigned __int128>(a) * b % mod; }

u64 power(u64 a, u64 k, u64 mod) {
  u64 result = 1;
  while (k) {
    if (k & 1)
      result = multiply(result, a, mod);
    a = multiply(a, a, mod);
    k >>= 1;
  }
  return result;
}

bool prime(u64 n) {
  if (n < 2 || n % 2 == 0)
    return n == 2;
  // n-1 = d * 2^s と分解する。下記の底で 64 ビット整数を確定判定できる。
  u64 d = n - 1;
  int s = 0;
  while (d % 2 == 0) {
    d /= 2;
    ++s;
  }
  for (u64 a : {2ULL, 325ULL, 9375ULL, 28178ULL, 450775ULL, 9780504ULL, 1795265022ULL}) {
    if (a % n == 0)
      continue;
    u64 x = power(a % n, d, n);
    if (x == 1 || x == n - 1)
      continue;
    for (int r = 1; r < s && x != n - 1; ++r) x = multiply(x, x, n);
    if (x != n - 1)
      return false;
  }
  return true;
}

u64 find_factor(u64 n) {
  if (n % 2 == 0)
    return 2;
  static mt19937_64 random(42);
  for (;;) {
    u64 c = 1 + random() % (n - 1);
    auto next = [=](u64 x) { return (multiply(x, x, n) + c) % n; };
    u64 slow = 2, fast = 2, divisor = 1;
    // 異なる速さで列を進め、ある素因数を法として値が一致する地点を探す。
    while (divisor == 1) {
      slow = next(slow);
      fast = next(next(fast));
      divisor = gcd(slow > fast ? slow - fast : fast - slow, n);
    }
    if (divisor != n)
      return divisor;
  }
}

void factorize(u64 n, vector<u64>& factors) {
  if (n == 1)
    return;
  if (prime(n)) {
    factors.push_back(n);
    return;
  }
  u64 d = find_factor(n);
  factorize(d, factors);
  factorize(n / d, factors);
}

int main() {
  FAST_IO

  int queries;
  cin >> queries;
  while (queries--) {
    u64 n;
    cin >> n;
    vector<u64> factors;
    factorize(n, factors);
    sort(factors.begin(), factors.end());
    cout << factors.size();
    for (u64 p : factors) cout << ' ' << p;
    cout << '\n';
  }
}
