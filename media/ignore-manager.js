const api = acquireVsCodeApi();

let state;

const get = id => document.getElementById(id);

function draw() {
    if (!state) return;
    const query = get('search').value.toLowerCase(), filter = get('filter').value;
    get('items').replaceChildren();
    get('rules').replaceChildren();
    const items = state.items.filter(item => (filter === 'all' || item.excluded === (filter === 'excluded')) && (item.path + ' ' + item.reason).toLowerCase().includes(query));
    get('count').textContent = items.length + ' items' + (state.truncated ? ' (first 3,000 entries; narrow the folder or exclude large directories)' : '');
    function row(container, title, detail, action, callback) {
        const li = document.createElement('li'), content = document.createElement('div'), small = document.createElement('small');
        content.textContent = title;
        small.textContent = detail;
        content.append(small);
        li.append(content);
        if (action) {
            const button = document.createElement('button');
            button.textContent = action;
            button.addEventListener('click', callback);
            li.append(button);
        }
        container.append(li);
    }
    items.forEach(item => row(get('items'), item.path + (item.directory ? '/' : ''), item.reason, item.excluded ? 'Restore' : 'Exclude', () => api.postMessage({
        type: 'toggle',
        path: item.path
    })));
    state.rules.filter(rule => (rule.pattern + ' ' + rule.source).toLowerCase().includes(query)).forEach(rule => row(get('rules'), rule.pattern, rule.source, rule.source === '.dirtreeignore' ? 'Remove rule' : '', () => api.postMessage({
        type: 'remove',
        pattern: rule.pattern
    })));
}

window.addEventListener('message', event => {
    if (event.data.type !== 'state') return;
    state = event.data;
    get('root').textContent = state.root;
    get('git').checked = state.respectGitignore;
    draw();
});

get('search').addEventListener('input', draw);

get('filter').addEventListener('change', draw);

get('refresh').addEventListener('click', () => api.postMessage({
    type: 'refresh'
}));

get('git').addEventListener('change', () => api.postMessage({
    type: 'git',
    value: get('git').checked
}));

get('add').addEventListener('submit', event => {
    event.preventDefault();
    api.postMessage({
        type: 'add',
        pattern: get('pattern').value
    });
    get('pattern').value = '';
});

api.postMessage({
    type: 'ready'
});
