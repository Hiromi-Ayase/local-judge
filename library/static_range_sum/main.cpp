#include <cstdio>
#include <vector>

int main() {
    int n, q;
    std::scanf("%d%d", &n, &q);
    // prefix[i] は先頭 i 個の和。合計は 32 ビットを超えることがある。
    std::vector<long long> prefix(n + 1, 0);
    for (int i = 0; i < n; ++i) {
        int value;
        std::scanf("%d", &value);
        prefix[i + 1] = prefix[i] + value;
    }
    for (int i = 0; i < q; ++i) {
        int left, right;
        std::scanf("%d%d", &left, &right);
        std::printf("%lld\n", prefix[right] - prefix[left]);
    }
}
