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

  string text;
  cin >> text;
  // z[i] は文字列全体と i 文字目から始まる接尾辞の共通接頭辞の長さ。
  auto z = atcoder::z_algorithm(text);
  for (int i = 0; i < static_cast<int>(z.size()); ++i) {
    printf("%s%d", i == 0 ? "" : " ", z[i]);
  }
  puts("");
}
