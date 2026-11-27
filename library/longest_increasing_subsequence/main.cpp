#include <algorithm>
#include <cstdio>
#include <vector>

int main() {
    int n;
    std::scanf("%d", &n);
    std::vector<int> tails, last, previous(n, -1);
    for (int i = 0; i < n; ++i) {
        int x;
        std::scanf("%d", &x);
        // tails[k] は長さ k+1 の増加部分列の末尾に置ける最小値。
        int k = std::lower_bound(tails.begin(), tails.end(), x) - tails.begin();
        if (k > 0) previous[i] = last[k - 1];
        if (k == static_cast<int>(tails.size())) {
            tails.push_back(x);
            last.push_back(i);
        } else {
            tails[k] = x;
            last[k] = i;
        }
    }
    std::vector<int> indices;
    for (int i = last.back(); i != -1; i = previous[i]) indices.push_back(i);
    std::reverse(indices.begin(), indices.end());
    std::printf("%zu\n", indices.size());
    for (int i : indices) std::printf("%d ", i);
    std::puts("");
}
