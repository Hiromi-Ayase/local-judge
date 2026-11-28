use std::io;

// 残りを全て加えても記録を超えなければ、その先を探索しない。
fn search(available: u64, chosen: u64, neighbors: &[u64], best: &mut u64) {
    if available.count_ones() + chosen.count_ones() <= best.count_ones() {
        return;
    }
    if available == 0 {
        *best = chosen;
        return;
    }
    let v = available.trailing_zeros() as usize;
    let bit = 1 << v;
    let rest = available ^ bit;
    search(rest & !neighbors[v], chosen | bit, neighbors, best);
    if rest & neighbors[v] != 0 {
        search(rest, chosen, neighbors, best);
    }
}

fn main() {
    let input = io::read_to_string(io::stdin()).unwrap();
    let mut tokens = input.split_whitespace();
    let mut next = || tokens.next().unwrap().parse::<i64>().unwrap();
    let (n, m) = (next() as usize, next());
    let mut neighbors = vec![0u64; n];
    for _ in 0..m {
        let (u, v) = (next() as usize, next() as usize);
        neighbors[u] |= 1 << v;
        neighbors[v] |= 1 << u;
    }
    let mut best = 0;
    search((1u64 << n) - 1, 0, &neighbors, &mut best);
    println!("{}", best.count_ones());
    for v in 0..n {
        if best >> v & 1 == 1 {
            print!("{v} ");
        }
    }
    println!();
}
