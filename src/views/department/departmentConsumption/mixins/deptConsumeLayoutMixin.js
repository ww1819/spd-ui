export default {
  activated() {
    this.$nextTick(() => this.updateTableHeight());
  },
  beforeDestroy() {
    window.removeEventListener('resize', this.updateTableHeight);
  },
  watch: {
    showSearch() {
      this.$nextTick(() => this.updateTableHeight());
    }
  },
  methods: {
    initDeptConsumeLayout() {
      this.$nextTick(() => {
        this.updateTableHeight();
        setTimeout(() => this.updateTableHeight(), 80);
      });
      window.addEventListener('resize', this.updateTableHeight);
    },
    updateTableHeight() {
      this.$nextTick(() => {
        const panel = this.$refs.tablePanel;
        if (!panel) return;
        const h = Math.floor(panel.clientHeight);
        if (h > 120) {
          this.tableHeight = h;
          this.$nextTick(() => {
            if (this.$refs.reportTable && this.$refs.reportTable.doLayout) {
              this.$refs.reportTable.doLayout();
            }
          });
        }
      });
    },
    getDeptConsumeRowKey(row) {
      return (row && row._rowKey) || '';
    },
    deptConsumeRowClassName({ row }) {
      const key = this.getDeptConsumeRowKey(row);
      if (key && this.selectedRowKeys.indexOf(key) !== -1) {
        return 'dept-consume-row-selected';
      }
      return '';
    },
    handleSelectionChange(selection) {
      this.selectedRowKeys = (selection || []).map(row => this.getDeptConsumeRowKey(row));
    },
    handleDeptConsumeRowDblclick(row) {
      const table = this.$refs.reportTable;
      if (!table || !row) return;
      const key = this.getDeptConsumeRowKey(row);
      const storeSelection = (table.store && table.store.states && table.store.states.selection) || table.selection || [];
      const selected = !!(key && (
        this.selectedRowKeys.indexOf(key) !== -1 ||
        storeSelection.some(r => this.getDeptConsumeRowKey(r) === key)
      ));
      table.toggleRowSelection(row, !selected);
    },
    saveMoreSearchDefaults() {
      const bar = this.$refs.moreSearchBar;
      if (bar && typeof bar.saveDefaults === 'function') {
        bar.saveDefaults();
      }
    }
  }
};
