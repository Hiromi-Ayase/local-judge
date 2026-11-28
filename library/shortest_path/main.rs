use std::io::{self, Write};
use std::{cmp::Reverse, collections::BinaryHeap};

fn main() {
    let input = io::read_to_string(io::stdin()).unwrap();
    let mut tokens = input.split_whitespace();
    let mut next = || tokens.next().unwrap().parse::<i64>().unwrap();
    let mut out = io::BufWriter::new(io::stdout().lock());
    let (n, m, s, t) = (next() as usize, next(), next() as usize, next() as usize);
    let mut graph = vec![Vec::new(); n];
    for _ in 0..m {
        let (u, v, w) = (next() as usize, next() as usize, next());
        graph[u].push((v, w));
    }
    let mut dist = vec![i64::MAX; n];
    let mut parent = vec![0; n];
    dist[s] = 0;
    let mut queue = BinaryHeap::from([Reverse((0, s))]);
    while let Some(Reverse((d, u))) = queue.pop() {
        if d != dist[u] {
            continue;
        }
        if u == t {
            break;
        }
        for &(v, w) in &graph[u] {
            if d + w < dist[v] {
                dist[v] = d + w;
                parent[v] = u;
                queue.push(Reverse((d + w, v)));
            }
        }
    }
    if dist[t] == i64::MAX {
        println!("-1");
        return;
    }
    let mut path = Vec::new();
    let mut v = t;
    while v != s {
        path.push((parent[v], v));
        v = parent[v];
    }
    writeln!(out, "{} {}", dist[t], path.len()).unwrap();
    for (u, v) in path.into_iter().rev() {
        writeln!(out, "{u} {v}").unwrap();
    }
}
