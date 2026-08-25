# Plan: Terminal Unix Superpowers & Sandbox Games Roadmap

## Summary
1. **Terminal Unix Superpowers**: Expand `src/utils/terminal/commands.ts` and `src/utils/terminal/vfs.ts` with standard Unix commands: `grep`, `find`, `head`, `tail`, `wc`, `top`/`ps`, `uptime`, `env`, `rot13`, `base64`, `cal`, `who`, `chmod`, and `rm`. This allows users to inspect VFS, decode ciphers natively, and experience a full Linux-like workstation.
2. **Next-Gen Sandbox Roadmap**: Create `sandbox-roadmap.md` documenting detailed architectural and mathematical designs for 4 new zero-dependency HTML5 Canvas simulations:
   - *Quantum Wave Packet Tunneling (Crank-Nicolson algorithm)*
   - *Lattice Boltzmann Aerodynamic Wind Tunnel (D2Q9 LBM)*
   - *Parametric 3D L-System Fractal Forest (Procedural Botany)*
   - *Voronoi Rigid-Body Shatter & Fracture Physics*

## Files Touched
1. `src/utils/terminal/commands.ts`: Implement new command handlers (`grep`, `find`, `head`, `tail`, `wc`, `top`, `ps`, `uptime`, `env`, `rot13`, `base64`, `cal`, `who`, `chmod`, `rm`), update `help`, and add Tab autocomplete for new utilities.
2. `src/utils/terminal/vfs.ts`: Add `bin/grep`, `bin/find`, `bin/top`, `bin/rot13`, etc., and helper methods for line counting, searching, and deleting nodes.
3. `tests/verify-build.mjs`: Add automated assertions for new terminal commands.
4. `sandbox-roadmap.md`: Comprehensive design artifact for future sandboxes.

## Verification
- Run `node tests/verify-build.mjs` ensuring all routes, terminal commands (`grep`, `rot13`, `find`, `top`), and VFS assertions pass with exit code 0.
- Verify live preview in browser.
- Log task completion with `mimori log`.
