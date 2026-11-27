#include <algorithm>
#include <cstdio>
#include <numeric>
#include <random>
#include <vector>

using U64 = unsigned long long;

U64 multiply(U64 a, U64 b, U64 mod) {
    return static_cast<unsigned __int128>(a) * b % mod;
}

U64 power(U64 a, U64 k, U64 mod) {
    U64 result = 1;
    while (k) {
        if (k & 1) result = multiply(result, a, mod);
        a = multiply(a, a, mod);
        k >>= 1;
    }
    return result;
}

bool prime(U64 n) {
    if (n < 2 || n % 2 == 0) return n == 2;
    // n-1 = d * 2^s と分解する。下記の底で 64 ビット整数を確定判定できる。
    U64 d = n - 1;
    int s = 0;
    while (d % 2 == 0) { d /= 2; ++s; }
    for (U64 a : {2ULL, 325ULL, 9375ULL, 28178ULL, 450775ULL, 9780504ULL, 1795265022ULL}) {
        if (a % n == 0) continue;
        U64 x = power(a % n, d, n);
        if (x == 1 || x == n - 1) continue;
        for (int r = 1; r < s && x != n - 1; ++r) x = multiply(x, x, n);
        if (x != n - 1) return false;
    }
    return true;
}

U64 find_factor(U64 n) {
    if (n % 2 == 0) return 2;
    static std::mt19937_64 random(42);
    for (;;) {
        U64 c = 1 + random() % (n - 1);
        auto next = [=](U64 x) { return (multiply(x, x, n) + c) % n; };
        U64 slow = 2, fast = 2, divisor = 1;
        // 異なる速さで列を進め、ある素因数を法として値が一致する地点を探す。
        while (divisor == 1) {
            slow = next(slow);
            fast = next(next(fast));
            divisor = std::gcd(slow > fast ? slow - fast : fast - slow, n);
        }
        if (divisor != n) return divisor;
    }
}

void factorize(U64 n, std::vector<U64>& factors) {
    if (n == 1) return;
    if (prime(n)) { factors.push_back(n); return; }
    U64 d = find_factor(n);
    factorize(d, factors);
    factorize(n / d, factors);
}

int main() {
    int queries;
    std::scanf("%d", &queries);
    while (queries--) {
        U64 n;
        std::scanf("%llu", &n);
        std::vector<U64> factors;
        factorize(n, factors);
        std::sort(factors.begin(), factors.end());
        std::printf("%zu", factors.size());
        for (U64 p : factors) std::printf(" %llu", p);
        std::puts("");
    }
}
