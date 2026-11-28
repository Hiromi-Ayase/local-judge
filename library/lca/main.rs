use std::io::{self, Write};

fn main() {
    let input = io::read_to_string(io::stdin()).unwrap();
    let mut tokens = input.split_whitespace();
    let mut next = || tokens.next().unwrap().parse::<i64>().unwrap();
    let mut out = io::BufWriter::new(io::stdout().lock());
    let (n, q) = (next() as usize, next());
    let mut parent = vec![0; n];
    for p in &mut parent[1..] {
        *p = next() as usize;
    }
    let mut size = vec![1; n];
    let mut heavy = vec![None; n];
    for v in (1..n).rev() {
        let p = parent[v];
        size[p] += size[v];
        if heavy[p].is_none_or(|u| size[v] > size[u]) {
            heavy[p] = Some(v);
        }
    }
    let mut head = vec![0; n];
    for v in 1..n {
        let p = parent[v];
        head[v] = if heavy[p] == Some(v) { head[p] } else { v };
    }
    // 親の番号は子より小さい。頭の番号が大きい側を一つ上の連鎖へ移す。
    for _ in 0..q {
        let (mut u, mut v) = (next() as usize, next() as usize);
        while head[u] != head[v] {
            if head[u] < head[v] {
                std::mem::swap(&mut u, &mut v);
            }
            u = parent[head[u]];
        }
        writeln!(out, "{}", u.min(v)).unwrap();
    }
}
