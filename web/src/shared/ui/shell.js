/* The app shell seen from a feature. Features can't import the app or each other (ADR 0001),
   so the app plugs its functions in here and features call them:

   - Shell.render(): redraw the current view (does nothing before the app is shown).
   - Shell.chrome(): redraw the header and sidebar.
   - Shell.provide(name, fn) / Shell.command(name, ...args): a feature publishes a command
     ("tasks.form") that other features or the app can run without importing it. */
const commands = {};

const Shell = {
  render: function () { },
  // Redraw the header, sidebar and user card (after a name, photo or language change).
  chrome: function () { },
  route: function () { return ""; },
  // Make the next render rebuild the view even when the route is unchanged.
  reroute: function () { },
  // App version, from the ?v= the app module was loaded with.
  version: "dev",
  provide: function (name, fn) { commands[name] = fn; },
  command: function (name) {
    var fn = commands[name];
    if (!fn) throw new Error("No command " + name);
    return fn.apply(null, Array.prototype.slice.call(arguments, 1));
  },
};

export { Shell };
