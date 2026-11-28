use std::io;

fn main() {
    let input = io::read_to_string(io::stdin()).unwrap();
    let s = input.trim().as_bytes();
    let n = s.len();
    let mut rank: Vec<usize> = s.iter().map(|&c| 1 + c as usize).collect();
    let mut order: Vec<usize> = (0..n).collect();
    let mut step = 1;
    while step < n {
        // 長さ step の二つの順位で、長さ 2*step の接頭辞を比較する。
        let key = |i: usize| (rank[i], rank.get(i + step).copied().unwrap_or(0));
        order.sort_unstable_by_key(|&i| key(i));
        let mut new_rank = vec![0; n];
        new_rank[order[0]] = 1;
        for pair in order.windows(2) {
            let (a, b) = (pair[0], pair[1]);
            new_rank[b] = new_rank[a] + usize::from(key(a) != key(b));
        }
        rank = new_rank;
        if rank[order[n - 1]] == n {
            break;
        }
        step *= 2;
    }
    let mut position = vec![0; n];
    for (i, &v) in order.iter().enumerate() {
        position[v] = i;
    }
    let mut total = n as u64 * (n as u64 + 1) / 2;
    let mut common = 0;
    for i in 0..n {
        if position[i] == 0 {
            common = 0;
            continue;
        }
        let j = order[position[i] - 1];
        while i + common < n && j + common < n && s[i + common] == s[j + common] {
            common += 1;
        }
        total -= common as u64;
        common = common.saturating_sub(1);
    }
    println!("{total}");
}
