#include <atcoder/modint>
#include <cstdio>
#include <utility>
#include <vector>

using Mint = atcoder::modint998244353;

int main() {
    int n;
    std::scanf("%d", &n);
    std::vector<std::vector<Mint>> a(n, std::vector<Mint>(n));
    for (auto& row : a) for (auto& entry : row) {
        int x;
        std::scanf("%d", &x);
        entry = x;
    }
    Mint det = 1;
    for (int j = 0; j < n; ++j) {
        int pivot = j;
        while (pivot < n && a[pivot][j] == 0) ++pivot;
        if (pivot == n) {
            std::puts("0");
            return 0;
        }
        if (pivot != j) {
            std::swap(a[pivot], a[j]);
            det = -det;
        }
        // 他の行の定数倍を引いても行列式は変わらない。最後に対角成分の積が残る。
        det *= a[j][j];
        Mint inverse = a[j][j].inv();
        for (int i = j + 1; i < n; ++i) {
            Mint ratio = a[i][j] * inverse;
            for (int k = j + 1; k < n; ++k) a[i][k] -= ratio * a[j][k];
        }
    }
    std::printf("%d\n", det.val());
}
