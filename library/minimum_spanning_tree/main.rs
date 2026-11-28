use std::io::{self, Write};

fn root(parent: &mut [i32], v: usize) -> usize {
    if parent[v] < 0 {
        return v;
    }
    let p = parent[v] as usize;
    let r = root(parent, p);
    parent[v] = r as i32;
    r
}

fn main() {
    let input = io::read_to_string(io::stdin()).unwrap();
    let mut tokens = input.split_whitespace();
    let mut next = || tokens.next().unwrap().parse::<i64>().unwrap();
    let mut out = io::BufWriter::new(io::stdout().lock());
    let (n, m) = (next() as usize, next() as usize);
    let mut edges = Vec::with_capacity(m);
    for id in 0..m {
        let (u, v, w) = (next() as usize, next() as usize, next());
        edges.push((w, u, v, id));
    }
    edges.sort_unstable();
    let mut parent = vec![-1; n];
    let mut total = 0;
    let mut chosen = Vec::new();
    for (w, u, v, id) in edges {
        let (mut a, mut b) = (root(&mut parent, u), root(&mut parent, v));
        if a == b {
            continue;
        }
        if parent[a] > parent[b] {
            std::mem::swap(&mut a, &mut b);
        }
        parent[a] += parent[b];
        parent[b] = a as i32;
        total += w;
        chosen.push(id);
    }
    writeln!(out, "{total}").unwrap();
    for id in chosen {
        write!(out, "{id} ").unwrap();
    }
    writeln!(out).unwrap();
}
