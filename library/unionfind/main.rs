use std::io::{self, BufWriter, Read, Write};

fn find(parent: &mut [usize], mut vertex: usize) -> usize {
    // 根へ向かいながら、親を一段飛ばして経路を短くする。
    while parent[vertex] != vertex {
        parent[vertex] = parent[parent[vertex]];
        vertex = parent[vertex];
    }
    vertex
}

fn main() {
    let mut input = String::new();
    io::stdin().read_to_string(&mut input).unwrap();
    let mut numbers = input.split_ascii_whitespace().map(|s| s.parse::<usize>().unwrap());
    let n = numbers.next().unwrap();
    let q = numbers.next().unwrap();
    let mut parent: Vec<usize> = (0..n).collect();
    let mut size = vec![1; n];
    let mut out = BufWriter::new(io::stdout().lock());
    for _ in 0..q {
        let kind = numbers.next().unwrap();
        let mut u = find(&mut parent, numbers.next().unwrap());
        let mut v = find(&mut parent, numbers.next().unwrap());
        if kind == 0 {
            if u == v {
                continue;
            }
            if size[u] < size[v] {
                std::mem::swap(&mut u, &mut v);
            }
            parent[v] = u; // 小さい集合を大きい集合につなぐ。
            size[u] += size[v];
        } else {
            writeln!(out, "{}", if u == v { 1 } else { 0 }).unwrap();
        }
    }
}
