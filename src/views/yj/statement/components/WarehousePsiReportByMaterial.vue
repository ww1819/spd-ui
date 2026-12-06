<template>
  <div class="app-container list-page first-inventory-page yj-stmt-query">
    <div class="form-fields-container list-query-panel" v-show="showSearch">
      <el-form :model="queryParams" ref="queryForm" size="small" :inline="true" class="query-form">
        <el-row :gutter="16" class="query-row-first">
          <el-col :span="24" class="query-row-first-inner">
            <el-form-item label="日期" class="query-item-inline query-item-date-range query-date-range-form-item">
              <el-date-picker
                v-model="queryParams.beginDate"
                type="date"
                value-format="yyyy-MM-dd"
                format="yyyy-MM-dd"
                placeholder="起始日期"
                clearable
                class="query-date-picker apply-query-date"
              />
              <span class="query-date-sep">至</span>
              <el-date-picker
                v-model="queryParams.endDate"
                type="date"
                value-format="yyyy-MM-dd"
                format="yyyy-MM-dd"
                placeholder="截止日期"
                clearable
                class="query-date-picker apply-query-date"
              />
            </el-form-item>
            <div class="query-select-wrapper more-search-select-wrap apply-query-field">
              <SelectDepartment
                v-model="queryParams.departmentId"
                :finance-pick-mode="true"
                clearable
                field-placeholder="科室"
              />
            </div>
            <div class="query-select-wrapper more-search-select-wrap apply-query-field">
              <SelectWarehouse
                v-model="queryParams.warehouseId"
                :excludeWarehouseType="['高值', '设备']"
                clearable
                placeholder="仓库"
              />
            </div>
            <div class="query-actions">
              <el-button type="primary" size="small" icon="el-icon-search" class="spd-btn spd-btn--primary" @click="handleQuery">搜索</el-button>
              <el-button size="small" icon="el-icon-refresh" class="spd-btn spd-btn--secondary" @click="resetQuery">重置</el-button>
            </div>
          </el-col>
        </el-row>
      </el-form>
    </div>

    <el-row :gutter="0" class="list-toolbar ctk-list-toolbar">
      <div class="list-toolbar-left">
        <el-button type="warning" size="small" icon="el-icon-download" class="spd-btn" @click="handleExport">导出</el-button>
      </div>
      <div class="list-toolbar-right">
        <right-toolbar :showSearch.sync="showSearch" @queryTable="getList"></right-toolbar>
      </div>
    </el-row>

    <div class="table-container" ref="tablePanel">
      <el-table
        ref="reportTable"
        class="yj-stmt-main-table"
        v-loading="loading"
        :data="inventoryList"
        :height="tableHeight"
        show-summary
        :summary-method="getTotalSummaries"
        :row-class-name="tableRowClassName"
        border
        stripe
        @selection-change="handleSelectionChange"
      >
        <el-table-column
          type="selection"
          width="48"
          align="center"
          header-align="center"
          class-name="yj-select-col col-serial-center"
          :selectable="rowSelectable"
        />
        <el-table-column
          label="序号"
          width="48"
          align="center"
          header-align="center"
          class-name="yj-index-col col-serial-center"
          show-overflow-tooltip
        >
          <template slot-scope="scope">
            <span class="col-serial-center-text">{{ (queryParams.pageNum - 1) * queryParams.pageSize + scope.$index + 1 }}</span>
          </template>
        </el-table-column>
        <el-table-column label="科室编码" align="left" header-align="center" prop="department_code" min-width="130" show-overflow-tooltip resizable>
          <template slot-scope="scope">
            <span :class="{ 'yj-subtotal-label': scope.row._isSubtotal }">{{ scope.row._isSubtotal ? '小计' : (scope.row.department_code || '') }}</span>
          </template>
        </el-table-column>
        <el-table-column label="科室名称" align="left" header-align="center" prop="department_name" min-width="180" show-overflow-tooltip resizable>
          <template slot-scope="scope">
            <span>{{ scope.row._isSubtotal ? '' : (scope.row.department_name || '') }}</span>
          </template>
        </el-table-column>
        <el-table-column label="库房分类" align="left" header-align="center" prop="warehouse_category_name" min-width="160" show-overflow-tooltip resizable>
          <template slot-scope="scope">
            <span>{{ scope.row._isSubtotal ? '' : (scope.row.warehouse_category_name || '') }}</span>
          </template>
        </el-table-column>
        <el-table-column label="数量" align="center" prop="qty" min-width="120" show-overflow-tooltip resizable>
          <template slot-scope="scope">
            <span :class="{ 'yj-subtotal-label': scope.row._isSubtotal }">{{ formatQty(scope.row.qty) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="金额" align="center" prop="amount" min-width="140" show-overflow-tooltip resizable>
          <template slot-scope="scope">
            <span :class="{ 'yj-subtotal-label': scope.row._isSubtotal }">{{ formatMoney(scope.row.amount) }}</span>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <div class="pagination-wrapper">
      <div class="pagination-container">
        <el-pagination
          background
          :current-page="queryParams.pageNum"
          :page-size="queryParams.pageSize"
          :page-sizes="[10, 20, 30, 50]"
          :total="total"
          :pager-count="7"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
        />
      </div>
    </div>
  </div>
</template>

<script>
import { deptConsumeByCategory } from "@/api/yj/init";
import SelectWarehouse from "@/components/SelectModel/SelectWarehouse";
import SelectDepartment from "@/components/SelectModel/SelectDepartment";
import RightToolbar from "@/components/RightToolbar";
import { exportPreviewRowsToXlsx } from "@/utils/importPreviewExport";

const SUM_QTY_PROPS = ["qty"];
const SUM_AMT_PROPS = ["amount"];

export default {
  name: "WarehousePsiReportByMaterial",
  components: { SelectWarehouse, SelectDepartment, RightToolbar },
  data() {
    return {
      loading: false,
      showSearch: true,
      tableHeight: 400,
      total: 0,
      inventoryList: [],
      selectedRows: [],
      grandTotalSums: {},
      queryParams: {
        pageNum: 1,
        pageSize: 10,
        warehouseId: null,
        departmentId: null,
        beginDate: this.getStatDate(),
        endDate: this.getEndDate()
      }
    };
  },
  watch: {
    showSearch() {
      this.$nextTick(() => this.updateTableHeight());
    }
  },
  mounted() {
    this.$nextTick(() => {
      this.updateTableHeight();
      setTimeout(() => this.updateTableHeight(), 80);
      requestAnimationFrame(() => this.getList());
    });
    window.addEventListener("resize", this.updateTableHeight);
  },
  activated() {
    this.$nextTick(() => this.updateTableHeight());
  },
  beforeDestroy() {
    window.removeEventListener("resize", this.updateTableHeight);
  },
  methods: {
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
    formatQty(val) {
      if (val === null || val === undefined || val === "") {
        return "0";
      }
      const n = Number(val);
      if (Number.isNaN(n)) {
        return "0";
      }
      return String(n);
    },
    formatMoney(val) {
      if (val === null || val === undefined || val === "") {
        return "0.00";
      }
      const n = Number(val);
      if (Number.isNaN(n)) {
        return "0.00";
      }
      return n.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    },
    toDayStart(dateStr) {
      if (!dateStr) return null;
      const s = String(dateStr).trim();
      if (!s) return null;
      return s.length === 10 ? `${s} 00:00:00` : s;
    },
    toDayEnd(dateStr) {
      if (!dateStr) return null;
      const s = String(dateStr).trim();
      if (!s) return null;
      return s.length === 10 ? `${s} 23:59:59` : s;
    },
    getStatDate() {
      const d = new Date();
      d.setDate(1);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");
      return `${y}-${m}-${day}`;
    },
    getEndDate() {
      const d = new Date();
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, "0");
      const last = new Date(y, d.getMonth() + 1, 0).getDate();
      return `${y}-${m}-${String(last).padStart(2, "0")}`;
    },
    buildQuery() {
      return {
        pageNum: this.queryParams.pageNum,
        pageSize: this.queryParams.pageSize,
        beginDate: this.toDayStart(this.queryParams.beginDate),
        endDate: this.toDayEnd(this.queryParams.endDate),
        warehouseId: this.queryParams.warehouseId || undefined,
        departmentId: this.queryParams.departmentId || undefined
      };
    },
    normalizeRow(row) {
      if (!row || typeof row !== "object") return row;
      const pick = (keys) => {
        for (let i = 0; i < keys.length; i++) {
          const k = keys[i];
          if (row[k] !== undefined && row[k] !== null) return row[k];
        }
        return null;
      };
      return {
        ...row,
        department_id: pick(["department_id", "departmentId"]),
        department_code: pick(["department_code", "departmentCode"]),
        department_name: pick(["department_name", "departmentName"]),
        warehouse_category_name: pick(["warehouse_category_name", "warehouseCategoryName", "wCategoryName"]),
        qty: pick(["qty", "quantity", "totalQty"]),
        amount: pick(["amount", "amt", "totalAmt"]),
        _isSubtotal: false
      };
    },
    departmentGroupKey(row) {
      if (!row) return "";
      if (row.department_id !== undefined && row.department_id !== null && row.department_id !== "") {
        return `id:${row.department_id}`;
      }
      return `code:${row.department_code || ""}|name:${row.department_name || ""}`;
    },
    toNum(val) {
      const n = Number(val);
      return Number.isNaN(n) ? 0 : n;
    },
    /** 相同科室相邻放一起；每个科室组后插入小计（含仅一条） */
    buildRowsWithSubtotal(rows) {
      const list = Array.isArray(rows) ? rows.slice() : [];
      list.sort((a, b) => {
        const codeA = String(a.department_code || "");
        const codeB = String(b.department_code || "");
        if (codeA !== codeB) return codeA.localeCompare(codeB, "zh-CN");
        const nameA = String(a.department_name || "");
        const nameB = String(b.department_name || "");
        if (nameA !== nameB) return nameA.localeCompare(nameB, "zh-CN");
        const catA = String(a.warehouse_category_name || "");
        const catB = String(b.warehouse_category_name || "");
        return catA.localeCompare(catB, "zh-CN");
      });
      const result = [];
      let i = 0;
      while (i < list.length) {
        const key = this.departmentGroupKey(list[i]);
        let j = i + 1;
        while (j < list.length && this.departmentGroupKey(list[j]) === key) {
          j += 1;
        }
        const group = list.slice(i, j);
        result.push(...group);
        let qtySum = 0;
        let amtSum = 0;
        group.forEach((r) => {
          qtySum += this.toNum(r.qty);
          amtSum += this.toNum(r.amount);
        });
        result.push({
          _isSubtotal: true,
          department_id: group[0].department_id,
          department_code: "小计",
          department_name: "",
          warehouse_category_name: "",
          qty: qtySum,
          amount: amtSum
        });
        i = j;
      }
      return result;
    },
    rowSelectable(row) {
      return !(row && row._isSubtotal);
    },
    tableRowClassName({ row }) {
      return row && row._isSubtotal ? "yj-subtotal-row" : "";
    },
    getList() {
      if (!this.queryParams.beginDate || !this.queryParams.endDate) {
        this.$modal && this.$modal.msgWarning
          ? this.$modal.msgWarning("请选择日期")
          : this.$message.warning("请选择日期");
        return;
      }
      this.loading = true;
      deptConsumeByCategory(this.buildQuery())
        .then((response) => {
          const rows = (response && response.rows) || [];
          const normalized = (rows || []).map((r) => this.normalizeRow(r));
          this.inventoryList = this.buildRowsWithSubtotal(normalized);
          this.total = response.total || 0;
          const psiSums =
            (response &&
              response.totalInfo &&
              response.totalInfo.params &&
              response.totalInfo.params.psiSums) ||
            {};
          this.grandTotalSums = psiSums || {};
          this.loading = false;
          this.$nextTick(() => this.updateTableHeight());
        })
        .catch((error) => {
          console.error("查询科室领用报表失败:", error);
          this.inventoryList = [];
          this.total = 0;
          this.grandTotalSums = {};
          this.loading = false;
          this.$nextTick(() => this.updateTableHeight());
        });
    },
    handleQuery() {
      this.queryParams.pageNum = 1;
      this.getList();
    },
    resetQuery() {
      this.resetForm("queryForm");
      this.queryParams.warehouseId = null;
      this.queryParams.departmentId = null;
      this.queryParams.beginDate = this.getStatDate();
      this.queryParams.endDate = this.getEndDate();
      this.queryParams.pageNum = 1;
      this.handleQuery();
    },
    handleSizeChange(val) {
      this.queryParams.pageSize = val;
      this.queryParams.pageNum = 1;
      this.getList();
    },
    handleCurrentChange(val) {
      this.queryParams.pageNum = val;
      this.getList();
    },
    handleSelectionChange(selection) {
      this.selectedRows = selection || [];
    },
    getTotalSummaries(param) {
      const { columns } = param;
      const sums = [];
      const src = this.grandTotalSums || {};
      columns.forEach((column, index) => {
        if (index === 0) {
          sums[index] = "合计";
          return;
        }
        const prop = column.property;
        if (!prop) {
          sums[index] = "";
          return;
        }
        if (SUM_QTY_PROPS.includes(prop)) {
          const v = src[prop] != null ? src[prop] : this.sumPage(prop);
          sums[index] = this.formatQty(v);
          return;
        }
        if (SUM_AMT_PROPS.includes(prop)) {
          const v = src[prop] != null ? src[prop] : this.sumPage(prop);
          sums[index] = this.formatMoney(v);
          return;
        }
        sums[index] = "";
      });
      return sums;
    },
    sumPage(prop) {
      return (this.inventoryList || []).reduce((acc, row) => {
        if (row && row._isSubtotal) return acc;
        const n = Number(row[prop]);
        return acc + (Number.isNaN(n) ? 0 : n);
      }, 0);
    },
    handleExport() {
      const rows = (this.selectedRows && this.selectedRows.length)
        ? this.selectedRows
        : (this.inventoryList || []);
      if (!rows.length) {
        this.$message.warning("暂无数据可导出");
        return;
      }
      const previewRows = rows.map((r, idx) => ({
        序号: idx + 1,
        科室编码: r._isSubtotal ? "小计" : (r.department_code || ""),
        科室名称: r._isSubtotal ? "" : (r.department_name || ""),
        库房分类: r._isSubtotal ? "" : (r.warehouse_category_name || ""),
        数量: Number(r.qty || 0),
        金额: Number(r.amount || 0)
      }));
      exportPreviewRowsToXlsx(previewRows, `dept_consume_by_category_${new Date().getTime()}.xlsx`, {
        sheetName: "科室领用报表"
      });
    }
  }
};
</script>

<style>
.app-container.first-inventory-page.yj-stmt-query {
  padding-top: 0 !important;
  padding-left: 0 !important;
  padding-right: 0 !important;
  padding-bottom: 0 !important;
  display: flex;
  flex-direction: column;
  height: 100% !important;
  max-height: 100% !important;
  min-height: 0 !important;
  overflow: hidden !important;
  box-sizing: border-box !important;
}

.yj-stmt-query .pagination-wrapper {
  display: flex !important;
  align-items: center !important;
  flex-wrap: nowrap !important;
  flex: 0 0 auto !important;
  gap: 12px !important;
  margin-top: 4px !important;
  margin-bottom: 0 !important;
  padding: 4px 0 6px !important;
  min-height: 40px !important;
  overflow: visible !important;
}
.yj-stmt-query .pagination-wrapper .pagination-container {
  position: relative !important;
  height: auto !important;
  min-height: 32px !important;
  margin-top: 0 !important;
  margin-bottom: 0 !important;
  margin-left: auto !important;
  padding: 0 4px !important;
  flex: 0 0 auto !important;
  overflow: visible !important;
  background: transparent !important;
}
.yj-stmt-query .pagination-wrapper .pagination-container .el-pagination {
  position: relative !important;
  right: auto !important;
  padding: 0 !important;
  white-space: nowrap;
  display: flex !important;
  align-items: center !important;
  flex-wrap: nowrap !important;
}

.yj-stmt-query .yj-stmt-main-table .el-table__header-wrapper th,
.yj-stmt-query .yj-stmt-main-table .el-table__header-wrapper th.el-table__cell,
.yj-stmt-query .yj-stmt-main-table .el-table__fixed-header-wrapper th,
.yj-stmt-query .yj-stmt-main-table .el-table__fixed-header-wrapper th.el-table__cell {
  background-color: #f1f5f9 !important;
  color: #334155 !important;
  font-size: 14px !important;
  font-weight: 700 !important;
  border-right-color: #e2e8f0 !important;
  border-bottom-color: #e2e8f0 !important;
  padding-top: 0 !important;
  padding-bottom: 0 !important;
  height: 42px !important;
  vertical-align: middle !important;
}
.yj-stmt-query .yj-stmt-main-table .el-table__header th.gutter {
  background-color: #f1f5f9 !important;
}
.yj-stmt-query .yj-stmt-main-table .el-table__header-wrapper th .cell,
.yj-stmt-query .yj-stmt-main-table .el-table__fixed-header-wrapper th .cell {
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  height: 42px !important;
  line-height: 20px !important;
  box-sizing: border-box !important;
  padding-left: 6px !important;
  padding-right: 6px !important;
}
.yj-stmt-query .yj-stmt-main-table .el-table__body td.el-table__cell {
  padding-top: 0 !important;
  padding-bottom: 0 !important;
  height: 42px !important;
  box-sizing: border-box !important;
}
.yj-stmt-query .yj-stmt-main-table .el-table__body td.el-table__cell > .cell {
  height: 42px !important;
  line-height: 20px !important;
  display: flex !important;
  align-items: center !important;
  box-sizing: border-box !important;
  padding-left: 6px !important;
  padding-right: 6px !important;
}
.yj-stmt-query .yj-stmt-main-table .el-table__body tr:hover > td {
  background-color: #D6EBFF !important;
}
.yj-stmt-query .yj-stmt-main-table .el-table__footer-wrapper td.el-table__cell {
  padding-top: 0 !important;
  padding-bottom: 0 !important;
  height: 42px !important;
}
.yj-stmt-query .yj-stmt-main-table .el-table__footer-wrapper td.el-table__cell > .cell {
  height: 42px !important;
  line-height: 20px !important;
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
}

.yj-stmt-query .yj-stmt-main-table.el-table {
  position: relative;
}
.yj-stmt-query .yj-stmt-main-table th.yj-select-col,
.yj-stmt-query .yj-stmt-main-table td.yj-select-col,
.yj-stmt-query .yj-stmt-main-table th.el-table-column--selection,
.yj-stmt-query .yj-stmt-main-table td.el-table-column--selection {
  position: sticky !important;
  left: 0 !important;
  z-index: 3;
  box-sizing: border-box !important;
  border-right: 1px solid #e2e8f0;
  text-align: center !important;
}
.yj-stmt-query .yj-stmt-main-table th.yj-index-col,
.yj-stmt-query .yj-stmt-main-table td.yj-index-col {
  position: sticky !important;
  left: 48px !important;
  z-index: 3;
  box-sizing: border-box !important;
  border-right: 1px solid #e2e8f0;
  text-align: center !important;
}
.yj-stmt-query .yj-stmt-main-table th.yj-select-col,
.yj-stmt-query .yj-stmt-main-table th.el-table-column--selection,
.yj-stmt-query .yj-stmt-main-table th.yj-index-col,
.yj-stmt-query .yj-stmt-main-table .el-table__footer-wrapper td.yj-select-col,
.yj-stmt-query .yj-stmt-main-table .el-table__footer-wrapper td.el-table-column--selection,
.yj-stmt-query .yj-stmt-main-table .el-table__footer-wrapper td.yj-index-col {
  z-index: 4;
  background-color: #f1f5f9 !important;
}
.yj-stmt-query .yj-stmt-main-table .el-table__footer-wrapper td.yj-select-col,
.yj-stmt-query .yj-stmt-main-table .el-table__footer-wrapper td.el-table-column--selection {
  position: sticky !important;
  left: 0 !important;
}
.yj-stmt-query .yj-stmt-main-table .el-table__footer-wrapper td.yj-index-col {
  position: sticky !important;
  left: 48px !important;
}
.yj-stmt-query .yj-stmt-main-table .el-table__body tr:not(:hover) > td.yj-select-col,
.yj-stmt-query .yj-stmt-main-table .el-table__body tr:not(:hover) > td.el-table-column--selection,
.yj-stmt-query .yj-stmt-main-table .el-table__body tr:not(:hover) > td.yj-index-col {
  background-color: #fff !important;
}
.yj-stmt-query .yj-stmt-main-table .el-table__body tr.el-table__row--striped:not(:hover) > td.yj-select-col,
.yj-stmt-query .yj-stmt-main-table .el-table__body tr.el-table__row--striped:not(:hover) > td.el-table-column--selection,
.yj-stmt-query .yj-stmt-main-table .el-table__body tr.el-table__row--striped:not(:hover) > td.yj-index-col {
  background-color: #fafafa !important;
}
.yj-stmt-query .yj-stmt-main-table .el-table__body tr:hover > td.yj-select-col,
.yj-stmt-query .yj-stmt-main-table .el-table__body tr:hover > td.el-table-column--selection,
.yj-stmt-query .yj-stmt-main-table .el-table__body tr:hover > td.yj-index-col {
  background-color: #D6EBFF !important;
}
.yj-stmt-query .yj-stmt-main-table td.yj-select-col .cell,
.yj-stmt-query .yj-stmt-main-table td.el-table-column--selection .cell,
.yj-stmt-query .yj-stmt-main-table td.yj-index-col .cell,
.yj-stmt-query .yj-stmt-main-table th.yj-select-col .cell,
.yj-stmt-query .yj-stmt-main-table th.el-table-column--selection .cell,
.yj-stmt-query .yj-stmt-main-table th.yj-index-col .cell {
  background-color: transparent !important;
  justify-content: center !important;
  text-align: center !important;
  width: 100%;
}
.yj-stmt-query .yj-stmt-main-table .col-serial-center-text {
  display: inline-block;
  width: 100%;
  text-align: center;
}
.yj-stmt-query .yj-stmt-main-table .el-table__body tr.el-table__row,
.yj-stmt-query .yj-stmt-main-table .el-table__body tr.el-table__row:hover {
  transition: none !important;
  transform: none !important;
  box-shadow: none !important;
}

.yj-stmt-query .yj-stmt-main-table .el-table__body-wrapper::-webkit-scrollbar {
  width: 8px !important;
  height: 12px !important;
}
.yj-stmt-query .yj-stmt-main-table .el-table__body-wrapper::-webkit-scrollbar:horizontal {
  height: 12px !important;
}
.yj-stmt-query .yj-stmt-main-table .el-table__body-wrapper::-webkit-scrollbar-thumb {
  background: #909090 !important;
  border-radius: 4px !important;
}
.yj-stmt-query .yj-stmt-main-table .el-table__body-wrapper::-webkit-scrollbar-track {
  background: #e8e8e8 !important;
  border-radius: 4px !important;
}

.yj-stmt-query .yj-stmt-main-table .el-table__body tr.yj-subtotal-row > td {
  background-color: #f8fafc !important;
  font-weight: 700 !important;
}
.yj-stmt-query .yj-stmt-main-table .el-table__body tr.yj-subtotal-row:hover > td {
  background-color: #eef2f7 !important;
}
.yj-stmt-query .yj-stmt-main-table .el-table__body tr.yj-subtotal-row > td.yj-select-col,
.yj-stmt-query .yj-stmt-main-table .el-table__body tr.yj-subtotal-row > td.el-table-column--selection,
.yj-stmt-query .yj-stmt-main-table .el-table__body tr.yj-subtotal-row > td.yj-index-col {
  background-color: #f8fafc !important;
}
.yj-stmt-query .yj-stmt-main-table .el-table__body tr.yj-subtotal-row:hover > td.yj-select-col,
.yj-stmt-query .yj-stmt-main-table .el-table__body tr.yj-subtotal-row:hover > td.el-table-column--selection,
.yj-stmt-query .yj-stmt-main-table .el-table__body tr.yj-subtotal-row:hover > td.yj-index-col {
  background-color: #eef2f7 !important;
}
.yj-stmt-query .yj-stmt-main-table .yj-subtotal-label {
  font-weight: 700;
}
</style>

<style scoped>
.app-container {
  margin-top: 0;
  padding-top: 0 !important;
  display: flex;
  flex-direction: column;
  height: 100%;
  max-height: 100%;
  min-height: 0;
  overflow: hidden;
  box-sizing: border-box;
}

.list-query-panel .el-form .query-row-first {
  margin-bottom: 0;
}
.list-query-panel .el-form .query-row-first-inner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  width: 100%;
}
.list-query-panel .el-form .query-row-first-inner > .el-form-item {
  margin-bottom: 0 !important;
  margin-right: 0 !important;
  display: inline-flex;
  align-items: center;
}
.list-query-panel .el-form .apply-query-field {
  width: 170px;
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
}
.list-query-panel .el-form .query-row-first-inner .more-search-select-wrap.apply-query-field > * {
  width: 100%;
}
.list-query-panel .el-form .query-row-first-inner .query-actions {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
  height: 32px;
}
.list-query-panel .el-form .query-row-first-inner .query-actions .el-button {
  margin: 0 !important;
}
.list-query-panel .el-form .query-row-first-inner .query-actions .el-button + .el-button {
  margin-left: 0 !important;
}
.list-query-panel .el-form .apply-query-date.el-date-editor {
  width: 148px;
}
.list-query-panel .el-form .query-date-range-form-item {
  margin-bottom: 0 !important;
  margin-right: 0 !important;
}
.list-query-panel .el-form .query-date-range-form-item .el-form-item__label {
  line-height: 32px;
  padding: 0 8px 0 0;
}
.list-query-panel .el-form .query-date-range-form-item .el-form-item__content {
  display: flex;
  flex-wrap: nowrap;
  align-items: center;
  gap: 6px 8px;
  line-height: 32px;
}
.query-date-sep {
  color: #909399;
  padding: 0 2px;
  line-height: 32px;
}

.form-fields-container {
  margin-bottom: 4px;
  margin-top: 0;
  flex: 0 0 auto;
}

.ctk-list-toolbar.list-toolbar {
  margin-top: 0 !important;
  margin-bottom: 4px !important;
  flex: 0 0 auto;
  flex-wrap: nowrap !important;
  align-items: center !important;
}

.table-container {
  margin-top: 0;
  margin-bottom: 0;
  overflow: hidden;
  width: 100%;
  min-width: 0;
  min-height: 0;
  position: relative;
  flex: 1 1 auto;
}
</style>
