import java.io.*;

public class Main {
    static int at(int[] a, int i) {
        return i < a.length ? a[i] : 0;
    }
    static void sort(int[] from, int[] to, int[] rank, int offset, int classes) {
        int[] count = new int[classes + 1];
        for (int i : from) count[at(rank, i + offset)]++;
        int pos = 0;
        for (int i = 0; i < count.length; i++) {
            int size = count[i];
            count[i] = pos;
            pos += size;
        }
        for (int i : from) to[count[at(rank, i + offset)]++] = i;
    }

    public static void main(String[] args) throws IOException {
        String s = new BufferedReader(new InputStreamReader(System.in)).readLine();
        int n = s.length();
        int[] rank = new int[n], order = new int[n], tmp = new int[n], newRank = new int[n];
        int classes = 256;
        for (int i = 0; i < n; i++) {
            rank[i] = s.charAt(i) + 1;
            order[i] = i;
        }
        // 二つの順位を安定な計数ソートで並べ、比較できる接頭辞の長さを倍にする。
        for (int step = 1; step < n; step *= 2) {
            sort(order, tmp, rank, step, classes);
            sort(tmp, order, rank, 0, classes);
            classes = 1;
            newRank[order[0]] = 1;
            for (int i = 1; i < n; i++) {
                int a = order[i - 1], b = order[i];
                if (rank[a] != rank[b] || at(rank, a + step) != at(rank, b + step))
                    classes++;
                newRank[b] = classes;
            }
            int[] swap = rank;
            rank = newRank;
            newRank = swap;
            if (classes == n)
                break;
        }
        for (int i = 0; i < n; i++) rank[order[i]] = i;
        long total = (long) n * (n + 1) / 2;
        int common = 0;
        for (int i = 0; i < n; i++) {
            if (rank[i] == 0) {
                common = 0;
                continue;
            }
            int j = order[rank[i] - 1];
            while (i + common < n && j + common < n && s.charAt(i + common) == s.charAt(j + common))
                common++;
            total -= common;
            if (common > 0)
                common--;
        }
        System.out.println(total);
    }
}
