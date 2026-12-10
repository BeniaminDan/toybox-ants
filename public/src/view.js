// How the yard fits a screen that changed size after it was laid out (a turned phone, a resized
// window, full screen). The yard keeps its own size, so nothing restarts: it's turned a quarter if
// that suits the new shape better, then scaled to cover the screen and centred.
export class View {
    scale = 1;
    turned = false;
    x = 0; // where the yard's corner lands on screen, px
    y = 0;

    constructor(width, height) {
        this.width = width; // the yard's size
        this.height = height;
        this.screenWidth = width;
        this.screenHeight = height;
    }

    fit(screenWidth, screenHeight) {
        Object.assign(this, { screenWidth, screenHeight });
        const straight = cover(this.width, this.height, screenWidth, screenHeight);
        const turned = cover(this.height, this.width, screenWidth, screenHeight);
        this.turned = turned < straight - 1e-9;
        this.scale = Math.min(straight, turned);
        const [w, h] = this.turned ? [this.height, this.width] : [this.width, this.height];
        this.x = (screenWidth - w * this.scale) / 2;
        this.y = (screenHeight - h * this.scale) / 2;
    }

    // How much of the yard can be seen, 0 to 1.
    get seen() {
        return Math.min(1, (this.screenWidth * this.screenHeight) / (this.width * this.height * this.scale ** 2));
    }

    apply(ctx) {
        ctx.translate(this.x, this.y);
        ctx.scale(this.scale, this.scale);
        if (this.turned) {
            ctx.translate(this.height, 0);
            ctx.rotate(Math.PI / 2);
        }
    }

    toYard(x, y) {
        const u = (x - this.x) / this.scale;
        const v = (y - this.y) / this.scale;
        return this.turned ? { x: v, y: this.height - u } : { x: u, y: v };
    }

    // Is a spot in the yard on screen, and clear of the corner buttons and the toolbar?
    clear(x, y, S) {
        const p = this.toScreen(x, y);
        return p.x > 30 * S && p.x < this.screenWidth - 30 * S && p.y > 70 * S && p.y < this.screenHeight - 100 * S;
    }

    toScreen(x, y) {
        const [u, v] = this.turned ? [this.height - y, x] : [x, y];
        return { x: this.x + u * this.scale, y: this.y + v * this.scale };
    }
}

// The scale that makes a box cover the screen.
function cover(width, height, screenWidth, screenHeight) {
    return Math.max(screenWidth / width, screenHeight / height);
}
